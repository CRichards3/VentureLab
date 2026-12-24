import { Path, fill, stroke, group, type Scene, type SceneNode } from '../engine/scene';
import { sheet } from '../engine/units';
import { paletteById, type Palette } from '../engine/palettes';
import { typeById, type TypeSet } from '../engine/types';
import { capRatio, fitSize, inkBox, measure, textNode, wrap, type FontKey, type TextOpts } from '../engine/text';
import { creditLines, type Credit } from '../engine/credits';
import { formatLatLon, type LL } from '../engine/geo';
import { markerBody, markerShape } from '../engine/marker';
import type { Feature } from '../data/bin';
import { MAX_MARKERS, type Design, type Marker } from './design';

export { Path, fill, stroke, group };
export interface TitleOpts { anchor?: 'top' | 'bottom'; align?: 'left' | 'right' | 'center'; max?: number; maxLines?: number; /** an extra line must win by this factor */ bias?: number; font?: FontKey; track?: number; caps?: boolean; /** baseline to baseline, in cap heights */ lead?: number }
export interface MarkerLook { /** colour just around the mark, usually the map ground */ halo: string; ink: string; /** used for hearts, houses and crosses */ accent?: string; /** centre of a dot */ core?: string; scale?: number; labels?: boolean; labelInk?: string; area?: Box; font?: FontKey; into?: SceneNode[] }
export class Kit {
  W: number; H: number; /** short side */ S: number; k: number; p: Palette; t: TypeSet; nodes: SceneNode[] = []; m: number; notes: string[] = []; credits: string[] = []; wide: boolean;
  constructor(public d: Design, public background?: string) {
    const s = d.sheet ?? sheet(d.size, d.shape); this.W = s.w; this.H = s.h; this.S = Math.min(s.w, s.h); this.k = this.S / 304.8; this.p = paletteById(d.palette); this.t = typeById(d.type); this.m = this.S * 0.065; this.wide = s.w > s.h * 1.02;
  }
  /** line width given at 12×16 in, scaled with the sheet, never thinner than a printer can hold */
  lw(mm: number, min = 0.1) { return Math.max(mm * this.k, min); }
  push(...n: SceneNode[]) { this.nodes.push(...n); }
  cased(s: string) { return this.t.caps ? s.toLocaleUpperCase() : s; }
  coords(p: LL, digits = 4) { return this.d.hide?.coords ? '' : formatLatLon(p, digits); }
  /** the small lines in reading order, without the empty ones */
  words(...s: (string | undefined | false)[]) { return s.filter(Boolean).join('   '); }
  text(s: string, color: string, font: FontKey, o: Omit<TextOpts, 'font'>, into: SceneNode[] = this.nodes, role: 'title' | 'text' | 'credit' = 'text') { if (s.trim()) into.push(textNode(s, color, { font, ...o }, role)); }
  /** Breaks a title over 1–3 lines and sets it as large as the box allows. Aligned on the ink, not on the letter's side bearing. Returns ink top and bottom. */
  titleBlock(s: string, color: string, x: number, y: number, w: number, h: number, o: TitleOpts = {}, into = this.nodes) {
    const c = (o.caps ?? this.t.caps) ? s.trim().toLocaleUpperCase() : s.trim(); if (!c) return { top: y, bottom: y, em: 0, lines: 0, left: x, right: x }; const f = o.font ?? this.t.display, tr = o.track ?? this.t.displayTrack, cr = capRatio(f), words = c.split(/\s+/); let bestL = [c], bestEm = 0, bestS = 0;
    const ink = (l: string) => inkBox(l, f, tr), up = (l: string) => { const u = ink(l).up; return u > cr * 1.03 ? u : Math.max(cr * 0.7, u); }, dn = (l: string) => Math.max(0.01, ink(l).down), wd = (l: string) => { const i = ink(l); return measure(l, f, 1, tr) - i.left - i.right; };
    const base = (o.lead ?? (this.t.caps && !o.font ? 1.16 : f === 'pinyon' ? 1.5 : 1.36)) * cr, pitchOf = (ls: string[]) => Math.max(base, ...ls.slice(0, -1).map((l, i) => dn(l) + up(ls[i + 1]) + cr * 0.24)), tall = (ls: string[]) => up(ls[0]) + pitchOf(ls) * (ls.length - 1) + dn(ls[ls.length - 1]);
    const tryL = (ls: string[]) => { const em = Math.min(o.max ?? 1e9, ...ls.map(l => w / Math.max(0.01, wd(l))), Math.max(0, h) / tall(ls)); const ws = ls.map(wd), even = ls.length < 2 ? 1 : 1 - 0.3 * (1 - Math.min(...ws) / Math.max(...ws)) - (words.length > 3 && ls.some(l => !l.includes(' ')) ? 0.08 : 0) + ls.slice(0, -1).reduce((a, l) => a + (/[,.;:!?–—]$/.test(l) ? 0.2 : /[,.;:!?–—] /.test(l) ? -0.06 : 0), 0), s = em * even; if (s > bestS * (bestS && ls.length > bestL.length ? o.bias ?? 1.04 : 1.0001)) { bestS = s; bestEm = em; bestL = ls; } };
    const rec = (i: number, ls: string[], left: number) => { if (left === 1) return tryL([...ls, words.slice(i).join(' ')]); for (let j = i + 1; j <= words.length - left + 1; j++) rec(j, [...ls, words.slice(i, j).join(' ')], left - 1); };
    for (let n = 1; n <= Math.min(o.maxLines ?? 3, words.length); n++) rec(0, [], n);
    bestEm = Math.max(bestEm, 1.8); const pitch = pitchOf(bestL), n = bestL.length, bottomD = dn(bestL[n - 1]) * bestEm, first = o.anchor === 'bottom' ? y - bottomD - pitch * bestEm * (n - 1) : y + up(bestL[0]) * bestEm; let left = Infinity, right = -Infinity;
    bestL.forEach((l, i) => { const k = ink(l), full = measure(l, f, bestEm, tr), W = wd(l) * bestEm, x0 = o.align === 'center' ? x - W / 2 : o.align === 'right' ? x - W : x; left = Math.min(left, x0); right = Math.max(right, x0 + W); void full; this.text(l, color, f, { size: bestEm, x: x0 - k.left * bestEm, y: first + i * pitch * bestEm, track: tr }, into, 'title'); });
    return { top: first - up(bestL[0]) * bestEm, bottom: first + pitch * bestEm * (n - 1) + bottomD, em: bestEm, lines: n, left, right };
  }
  /** body size in mm at 12×16, floor of 5.5 pt */
  bs(mm: number, scale = this.t.bodyScale) { return Math.max(mm * this.k * scale, 1.95); }
  /** A small line. With `width` it shrinks to fit, but never below 5.2 pt: past that it is cut with an ellipsis. */
  body(s: string, color: string, x: number, y: number, mm = 4, o: Partial<TextOpts> & { font?: FontKey; width?: number } = {}, into = this.nodes) {
    const font = o.font ?? this.t.body, tr = o.track ?? this.t.bodyTrack; let size = this.bs(mm), t = s;
    if (o.width) { const w = Math.max(1, o.width), fit = fitSize(s, font, w, size, tr); size = Math.max(1.84, fit); if (fit < size) { const cs = [...s]; while (cs.length > 1 && measure(cs.join('').trimEnd() + '…', font, size, tr) > w) cs.pop(); t = cs.join('').trimEnd() + '…'; } }
    this.text(t, color, font, { size, x, y, track: tr, align: o.align, rotate: o.rotate }, into); return size;
  }
  bodyWidth(s: string, mm: number, font = this.t.body, track = this.t.bodyTrack) { return measure(s, font, this.bs(mm), track); }
  wrapBody(s: string, mm: number, width: number, font = this.t.body) { return wrap(s, font, this.bs(mm), width, this.t.bodyTrack); }
  private creditSet(sources: Credit[], width: number) { const base = Math.max(1.85, 2.05 * this.k); return { base, lh: base * 1.25, lines: wrap(creditLines(sources).join('  ·  '), 'barlow', base, width, 0.02) }; }
  /** height the credit will take at this width, first cap to last baseline */
  creditHeight(sources: Credit[], width = this.W - 2 * this.m) { const c = this.creditSet(sources, width); return c.lines.length * c.lh; }
  /** Source credit: part of the art, always outlined, always inside the trim. y = last baseline, or with anchor 'top' the first cap line. */
  credit(sources: Credit[], color: string, x: number, y: number, o: { align?: 'left' | 'right' | 'center'; width?: number; anchor?: 'top' | 'bottom' } = {}, into = this.nodes) {
    this.credits = creditLines(sources); const { base, lh, lines } = this.creditSet(sources, o.width ?? this.W - 2 * this.m), y0 = o.anchor === 'top' ? y + base * 0.7 : y - (lines.length - 1) * lh;
    lines.forEach((l, i) => this.text(l, color, 'barlow', { size: base, x, y: y0 + i * lh, align: o.align, track: 0.02 }, into, 'credit')); return lines.length * lh;
  }
  /** Draws the design's markers. `at` places a point on the sheet, or returns null when it is out of the picture. */
  markers(at: (p: LL) => [number, number] | null, o: MarkerLook) {
    const into = o.into ?? this.nodes, r = this.S * 0.0185 * (o.scale ?? 1), a = o.area ?? { x0: 0, y0: 0, x1: this.W, y1: this.H }, put: Box[] = [];
    const spots = this.d.markers.slice(0, MAX_MARKERS).map(m => ({ m, q: at(m) })).filter((s): s is { m: Marker; q: [number, number] } => !!s.q && s.q[0] > a.x0 + r && s.q[0] < a.x1 - r && s.q[1] > a.y0 + r && s.q[1] < a.y1 - r); spots.forEach(({ m, q }) => m.style !== 'none' && put.push({ x0: q[0] - r * 1.5, x1: q[0] + r * 1.5, y0: q[1] - r * 1.5, y1: q[1] + r * 1.5 }));
    for (const { m, q: [x, y] } of spots) {
      const s = markerShape(m.style, x, y, r); if (s) { const body = markerBody(m.style, x, y, r), hot = m.style === 'dot' || m.style === 'ring' ? o.ink : o.accent ?? o.ink; into.push(stroke(body, o.halo, r * 0.72), fill(body, m.style === 'dot' && o.core ? o.core : o.halo), fill(s.path, hot, { evenodd: s.evenodd })); }
      if (!m.label.trim() || o.labels === false) continue; const font = o.font ?? this.t.strong, sz = this.bs(4.3), w = measure(m.label, font, sz, this.t.bodyTrack), g = r * (m.style === 'none' ? 0.4 : 1.9), up = sz * 0.36;
      const spotsFor: [number, number][] = [[x + g, y + up], [x - g - w, y + up], [x - w / 2, y - g - sz * 0.1], [x - w / 2, y + g + sz * 0.72], [x + g * 0.7, y - g * 0.8], [x + g * 0.7, y + g + sz * 0.5]];
      const boxOf = ([lx, ly]: [number, number]): Box => ({ x0: lx - sz * 0.15, x1: lx + w + sz * 0.15, y0: ly - sz * 0.85, y1: ly + sz * 0.3 }), clear = (b: Box) => b.x0 > a.x0 + this.m * 0.4 && b.x1 < a.x1 - this.m * 0.4 && b.y0 > a.y0 + this.m * 0.4 && b.y1 < a.y1 - this.m * 0.4 && !put.some(q => hits(q, b));
      const L = spotsFor.find(p => clear(boxOf(p))); if (!L) { this.notes.push(`No room for the label “${m.label}”`); continue; } put.push(boxOf(L)); const n = textNode(m.label, o.labelInk ?? o.ink, { font, size: sz, x: L[0], y: L[1], track: this.t.bodyTrack }); into.push(stroke(n.path, o.halo, sz * 0.26), n);
    }
  }
  /** Sets a column of words from the bottom up: credit, small lines, title. Returns the top of the title's ink. */
  foot(o: { x: number; w: number; y: number; title?: string; rows: (string | undefined | false)[]; ink: string; soft?: string; credits: Credit[]; h: number; max?: number; maxLines?: number; mm?: number; align?: 'left' | 'center' | 'right'; bias?: number; titleInk?: string; creditW?: number; font?: FontKey; gap?: number }) {
    const al = o.align ?? 'left', X = al === 'left' ? o.x : al === 'right' ? o.x + o.w : o.x + o.w / 2, mm = o.mm ?? 4.4, em = this.bs(mm), rows = o.rows.filter((r): r is string => !!r && !!r.trim()); let y = o.y;
    y -= this.credit(o.credits, o.soft ?? o.ink, X, y, { align: al, width: o.creditW ?? o.w }) + em * 0.55;
    for (let i = rows.length - 1; i >= 0; i--) { this.body(rows[i], o.ink, X, y, mm, { width: o.w, align: al, font: i ? this.t.figures : this.t.body }); y -= em * 1.42; }
    if (rows.length) y += em * 1.42 - em * (o.gap ?? 1.5) - this.S * 0.009; const t = this.titleBlock(o.title ?? this.d.title, o.titleInk ?? o.ink, X, y, o.w, o.h, { anchor: 'bottom', max: o.max ?? this.S * 0.2, maxLines: o.maxLines ?? 2, align: al, bias: o.bias, font: o.font }); return t.em ? t.top : y;
  }
  scene(name: string, extra: Partial<Scene> = {}): Scene {
    return { w: this.W, h: this.H, background: this.background ?? this.p.paper, nodes: this.nodes, title: [this.d.title, name].filter(Boolean).join(', '), credits: this.credits, notes: this.notes, ...extra };
  }
}

export type Proj = (x: number, y: number) => [number, number];
export interface Box { x0: number; y0: number; x1: number; y1: number }
function fBox(f: Feature): Box { const r = f[0]; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); y0 = Math.min(y0, r[i + 1]); y1 = Math.max(y1, r[i + 1]); } return { x0, y0, x1, y1 }; }
const boxes = new WeakMap<Feature, Box>();
export const featureBox = (f: Feature) => { let b = boxes.get(f); if (!b) boxes.set(f, (b = fBox(f))); return b; };
export const hits = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

/** Flat map projection onto the sheet: view centre lands on (px,py) mm */
/** `S` = the short side of the sheet: a view keeps its scale when the sheet is turned. */
export function flat(view: { cx: number; cy: number; span: number }, S: number, px: number, py: number) {
  const s = S / view.span; const f: Proj = (x, y) => [px + (x - view.cx) * s, py - (y - view.cy) * s];
  const world = (b: Box): Box => ({ x0: view.cx + (b.x0 - px) / s, x1: view.cx + (b.x1 - px) / s, y0: view.cy - (b.y1 - py) / s, y1: view.cy - (b.y0 - py) / s });
  return { f, s, world, view: { cx: view.cx, cy: view.cy, span: view.span, w: S, px, py }, inv: (x: number, y: number): [number, number] => [view.cx + (x - px) / s, view.cy - (y - py) / s] };
}
/** Keeps the whole sheet (bleed included) inside the baked data: limits the span first, then slides the centre. py = where the view centre sits, as a fraction of H. */
export function clampView(v: { cx: number; cy: number; span: number }, data: { hx: number; hy: number }, W: number, H: number, py = 0.5, px = 0.5) {
  const pad = 6.5, S = Math.min(W, H), up = H * py + pad, down = H * (1 - py) + pad, left = W * px + pad, right = W * (1 - px) + pad, span = Math.min(v.span, (2 * data.hx * S) / (W + 2 * pad), (2 * data.hy * S) / (H + 2 * pad)), mpp = span / S;
  return { span, cx: Math.max(-data.hx + left * mpp, Math.min(data.hx - right * mpp, v.cx)), cy: Math.max(-data.hy + down * mpp, Math.min(data.hy - up * mpp, v.cy)) };
}
export function addRing(p: Path, r: ArrayLike<number>, f: Proj, closed: boolean) {
  for (let i = 0; i < r.length; i += 2) { const [x, y] = f(r[i], r[i + 1]); if (i) p.lineTo(x, y); else p.moveTo(x, y); } if (closed) p.close();
}
export function polygons(fs: Feature[], f: Proj, within: Box) { const p = new Path(); for (const q of fs) if (hits(featureBox(q), within)) for (const r of q) addRing(p, r, f, true); return p; }
export function polylines(fs: Feature[], f: Proj, within: Box) { const p = new Path(); for (const q of fs) if (hits(featureBox(q), within)) addRing(p, q[0], f, false); return p; }
/** real street widths, m, by class (carriageway + pavements, roughly) */
export const STREET_M = [30, 24, 20, 16, 12, 9];
export function fmtDate(iso: string) { const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? `${+m[3]} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+m[2] - 1]} ${m[1]}` : iso; }
export const fmtInt = (v: number) => Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
