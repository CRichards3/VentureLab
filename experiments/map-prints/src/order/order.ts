/** Reads orders (JSON or a spreadsheet saved as CSV) and turns each into a finished design. Mistakes are reported in plain words, never guessed at. */
import { COMPS } from '../compositions';
import type { CompId, Design, Marker, MarkerStyle } from '../compositions/design';
import { normaliseDesign } from '../compositions/normalise';
import { showDesign } from '../compositions/presets';
import { searchCities } from '../data/gazetteer';
import { TYPESETS } from '../engine/types';
import { PALETTES } from '../engine/palettes';
import { parseSize, type Shape } from '../engine/units';
import type { LL } from '../engine/geo';
import { moveTo, refAt } from './place';
import { positionHelp, readPosition } from './locate';

export type Format = 'png' | 'pdf' | 'svg' | 'jpg';
export interface OrderPlace { at: string; label?: string; date?: string }
export interface Order {
  id: string; /** a collection piece ("05-winnipesaukee"), a drawing ("ripple"), or empty when `design` holds everything */ template?: string; /** any design fields, applied last */ design?: Partial<Design> & { sample?: string };
  /** coordinates, a map link, or a town */ at?: string; /** for the drawings made from two or three places */ places?: OrderPlace[];
  title?: string; subtitle?: string; note?: string; date?: string; size?: string; shape?: string; palette?: string; type?: string; frame?: string; look?: string; marker?: string; label?: string; /** width of the picture in km */ km?: string | number;
  /** a GPX file beside the order */ route?: string; bleed?: string | number; marks?: boolean | string; formats?: Format[] | string;
}
export interface OrderPlan { id: string; design: Design; sample?: string; route?: string; bleed: number; marks: boolean; formats: Format[]; notes: string[] }
export class OrderError extends Error {}
const FIELDS = ['id', 'template', 'design', 'at', 'places', 'title', 'subtitle', 'note', 'date', 'size', 'shape', 'palette', 'type', 'frame', 'look', 'marker', 'label', 'km', 'route', 'bleed', 'marks', 'formats'];
const ALIAS: Record<string, string> = { order: 'id', 'order id': 'id', 'order number': 'id', piece: 'template', drawing: 'template', place: 'at', location: 'at', coordinates: 'at', names: 'note', inscription: 'note', line: 'subtitle', 'second line': 'subtitle', colours: 'palette', colors: 'palette', lettering: 'type', border: 'frame', format: 'formats', gpx: 'route' };

/** RFC 4180: quotes, doubled quotes, commas and line breaks inside quotes. A semicolon or tab file works too. */
export function parseCsv(text: string): string[][] {
  const t = text.replace(/^\uFEFF/, ''), head = t.slice(0, t.search(/[\r\n]/) + 1 || undefined), sep = [',', ';', '\t'].map(s => [s, head.split(s).length] as const).sort((a, b) => b[1] - a[1])[0][0], rows: string[][] = []; let row: string[] = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; } else if (c === '"' && !cell) q = true; else if (c === sep) { row.push(cell); cell = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; } else cell += c; }
  if (q) throw new OrderError('A quotation mark in the CSV is never closed.'); if (cell || row.length) { row.push(cell); rows.push(row); } return rows.filter(r => r.some(c => c.trim()));
}
export function parseOrders(text: string): { orders: Order[]; notes: string[] } {
  const t = text.trim(), notes: string[] = []; if (!t) throw new OrderError('That file is empty.'); let raw: Record<string, any>[];
  if (t[0] === '{' || t[0] === '[') { let v: any; try { v = JSON.parse(t); } catch (e) { throw new OrderError(`That JSON does not parse: ${(e as Error).message}`); } raw = Array.isArray(v) ? v : Array.isArray(v.orders) ? v.orders : [v]; if (raw.some(r => !r || typeof r !== 'object' || Array.isArray(r))) throw new OrderError('Each order must be an object with fields.'); raw = raw.map(r => (typeof r.comp === 'string' ? { id: r.id ?? r.title, design: r } : r)); }
  else {
    const rows = parseCsv(t), head = rows[0].map(h => h.trim()); if (rows.length < 2) throw new OrderError('The CSV has a header but no orders under it.');
    raw = rows.slice(1).map(r => { const o: Record<string, any> = {}; head.forEach((h, i) => { const v = (r[i] ?? '').trim(), m = h.toLowerCase().match(/^(place|at|label|date)\s*([123])$/); if (!v) return; if (m) { const list = (o.places ??= []), j = +m[2] - 1; (list[j] ??= { at: '' })[m[1] === 'place' ? 'at' : m[1]] = v; } else o[h] = v; }); if (o.places) o.places = [...o.places].map(p => p ?? { at: '' }); return o; });
  }
  const unknown = new Set<string>(), ids = new Set<string>(); const orders = raw.map((r, i) => { const o: Record<string, any> = {}; for (const [k, v] of Object.entries(r)) { const key = k.trim().toLowerCase(), f = ALIAS[key] ?? key; if (FIELDS.includes(f)) { if (v !== '' && v != null) o[f] = v; } else unknown.add(k); } let id = String(o.id ?? `order-${i + 1}`).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.-]+/g, '-').replace(/^[.-]+|-+$/g, '').slice(0, 60) || `order-${i + 1}`; if (ids.has(id.toLowerCase())) { let n = 2; while (ids.has(`${id}-${n}`.toLowerCase())) n++; id = `${id}-${n}`; } ids.add(id.toLowerCase()); return { ...o, id } as Order; });
  if (unknown.size) notes.push(`Columns not used: ${[...unknown].join(', ')}.`); return { orders, notes };
}
/** "3", "3mm", "0.125in", "1/8 in", "none" → mm */
export function parseBleed(v: string | number | undefined): number {
  if (v === undefined || v === '' || v === 'none') return 0; const s = String(v).trim().toLowerCase(), m = s.match(/^(?:(\d+)\/(\d+)|(\d*\.?\d+))\s*(mm|in|inch|")?$/); if (!m) throw new OrderError(`Bleed “${v}” is not a size. Write 3mm or 1/8in.`); const n = m[1] ? +m[1] / +m[2] : +m[3], mm = m[4] && m[4] !== 'mm' ? n * 25.4 : n; if (mm > 6) throw new OrderError(`Bleed can be 6 mm at most, not ${mm.toFixed(1)} mm.`); return +mm.toFixed(3);
}
export function parseDay(v: string): string {
  const s = v.trim(); if (!s) return ''; const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/); if (m) { const d = new Date(`${s}T00:00:00Z`); if (Number.isNaN(+d) || d.toISOString().slice(0, 10) !== s) throw new OrderError(`${s} is not a real date.`); return s; }
  if (/^\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}$/.test(s)) throw new OrderError(`The date “${s}” could be read two ways. Write it as 2025-03-04.`); return s;
}
export function findPlace(text: string): LL & { name?: string; country?: string } { const p = readPosition(text); if (p) return p; const c = searchCities(text, 1)[0]; if (c) return { lat: c.lat, lon: c.lon, name: c.name, country: c.country }; throw new OrderError(`“${text}”: ${positionHelp(text)}`); }
const choose = <T extends { id: string; name: string }>(list: T[], v: string, what: string) => { const k = v.trim().toLowerCase(), hit = list.find(x => x.id.toLowerCase() === k || x.name.toLowerCase() === k); if (!hit) throw new OrderError(`There is no ${what} called “${v}”. Choose from ${list.map(x => x.name).join(', ')}.`); return hit.id; };
const truthy = (v: unknown) => v === true || /^(yes|y|true|1)$/i.test(String(v ?? ''));

/** One order → one design. `templates` are saved designs by id. */
export function planOrder(o: Order, templates: Record<string, Partial<Design> & { sample?: string }> = {}): OrderPlan {
  const notes: string[] = []; let base: Partial<Design> & { sample?: string }, fresh = false;
  if (o.template) { const k = String(o.template).trim().toLowerCase(), id = Object.keys(templates).find(t => t.toLowerCase() === k || t.toLowerCase().startsWith(`${k}-`)), c = COMPS.find(x => x.id === k || x.name.toLowerCase() === k); if (id) base = templates[id]; else if (c) { const s = showDesign(c.id); base = { ...s.design, sample: s.sample } as any; fresh = true; } else throw new OrderError(`There is no template called “${o.template}”.`); } else base = o.design ?? {}; if (!o.template && !o.design) throw new OrderError('The order needs a template or a design.');
  if (!COMPS.some(c => c.id === (o.design?.comp ?? base.comp))) throw new OrderError('The design does not name a drawing Hachure knows.');
  let d = normaliseDesign({ ...base, ...(o.template ? {} : o.design) }); if (o.size) { const s = parseSize(String(o.size)); if (!s) throw new OrderError(`Size “${o.size}” is not one Hachure prints. Try 18x24, 24x18, A3 or 50x70cm.`); d = { ...d, size: s.size, shape: s.shape === 'square' ? 'square' : s.shape === 'landscape' ? 'landscape' : d.shape === 'square' ? 'portrait' : d.shape }; }
  if (o.shape) { const s = String(o.shape).trim().toLowerCase(); if (!['portrait', 'landscape', 'square'].includes(s)) throw new OrderError(`Shape “${o.shape}” must be portrait, landscape or square.`); d = { ...d, shape: s as Shape }; }
  if (o.palette) d.palette = choose(PALETTES, String(o.palette), 'palette'); if (o.type) d.type = choose(TYPESETS, String(o.type), 'lettering'); if (o.frame) { const f = String(o.frame).trim().toLowerCase(); if (!['none', 'hairline', 'double', 'mat', 'neatline'].includes(f)) throw new OrderError(`Border “${o.frame}” must be none, hairline, double, mat or neatline.`); d.frame = f as Design['frame']; } if (o.look !== undefined) { const looks = COMPS.find(c => c.id === d.comp)!.looks ?? [], k = String(o.look).trim().toLowerCase(), hit = looks.find(l => l.id === k || l.name.toLowerCase() === k); if (!hit) throw new OrderError(looks.length ? `Look “${o.look}” must be one of ${looks.map(l => l.name).join(', ')}.` : 'That drawing has only one look.'); d.variant = hit.id; }
  const words = o.title !== undefined || o.subtitle !== undefined || o.note !== undefined || o.date !== undefined; if (o.at || (words && o.template)) { d.title = ''; d.subtitle = ''; d.inscription = ''; d.date = ''; }
  if (o.at) { const p = findPlace(String(o.at)); const km = o.km ? Number(o.km) : 0; if (o.km && !(km >= 0.5 && km <= 400)) throw new OrderError('Width in km must be between 0.5 and 400.'); if (['route', 'trio', 'trip'].includes(COMPS.find(c => c.id === d.comp)!.subject)) throw new OrderError('That drawing is not made from one place. Use the place 1, place 2 and place 3 columns, or a route.'); d = moveTo(d, p, km ? km * 1000 : undefined); if (p.name && !o.subtitle) { d.subtitle = `${p.name}, ${p.country}`; notes.push(`Placed at the middle of ${p.name}, ${p.country}.`); } }
  if (o.places?.length) { const t = d.trio.slice() as Design['trio']; o.places.slice(0, 3).forEach((q, i) => { if (!q.at) return; const p = findPlace(String(q.at)); t[i] = { placeId: refAt('place', p, 3000), spot: { lat: p.lat, lon: p.lon }, label: q.label ?? (p.name ? `${p.name}` : ''), date: q.date ? parseDay(q.date) : '' }; }); d.trio = t; if (d.comp === 'throughline') d.variant = o.places.length === 2 ? 'two' : ''; else if (d.comp === 'overlap' && o.places.length < 3) throw new OrderError('Overlap needs three places: yours, theirs and the one you share.'); }
  if (o.title !== undefined) d.title = String(o.title); if (o.subtitle !== undefined) d.subtitle = String(o.subtitle); if (o.note !== undefined) d.inscription = String(o.note); if (o.date !== undefined) d.date = parseDay(String(o.date));
  if (o.marker !== undefined || o.label !== undefined) { const st = String(o.marker ?? d.markers[0]?.style ?? 'dot').trim().toLowerCase(); if (!['dot', 'ring', 'heart', 'house', 'dock', 'canoe', 'cross', 'none'].includes(st)) throw new OrderError(`Marker “${o.marker}” must be dot, ring, heart, house, dock, canoe, cross or none.`); const m: Marker = { ...d.spot, ...d.markers[0], style: st as MarkerStyle, label: String(o.label ?? d.markers[0]?.label ?? '') }; d.markers = st === 'none' && !o.label ? [] : [m, ...d.markers.slice(1)]; }
  if (o.template && o.design) d = normaliseDesign({ ...d, ...o.design }); const f = o.formats === undefined ? ['png', 'pdf'] : (Array.isArray(o.formats) ? o.formats : String(o.formats).toLowerCase().split(/[\s,;+/]+/)).filter(Boolean); for (const x of f) if (!['png', 'pdf', 'svg', 'jpg'].includes(x)) throw new OrderError(`Format “${x}” must be png, pdf, svg or jpg.`);
  const bleed = parseBleed(o.bleed), marks = truthy(o.marks); if (marks && !bleed) notes.push('Crop marks need a bleed, so they were left off.'); if (fresh && !o.at && !o.places?.length && !o.design) notes.push('No place was given, so this is the sample place.');
  const sample = (o.design as any)?.sample ?? base.sample; return { id: o.id, design: normaliseDesign(d), ...(sample && !o.route ? { sample } : {}), ...(o.route ? { route: String(o.route) } : {}), bleed, marks: marks && bleed > 0, formats: [...new Set(f)] as Format[], notes };
}
export type { CompId };
