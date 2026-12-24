import raw from './products.json';
import type { Design } from '../compositions/design';
import { normaliseDesign } from '../compositions/normalise';
import { moveTo } from '../order/place';
import { readPosition } from '../order/locate';
import { localFrame, type LL } from '../engine/geo';
import type { Scene } from '../engine/scene';
import type { Order } from '../order/order';
const designs = import.meta.glob('../../collection/designs/*.json', { eager: true, import: 'default' }) as Record<string, Partial<Design>>;
export type Group = 'Lakes and cabins' | 'Mountains' | 'Two people' | 'Homes';
export interface Product { id: string; design: string; group: Group; price: number; name: string; lead: string; body: string; ask: string[]; data: string; palettes: [string, string][]; /** can the mark be moved on this drawing without drawing a new map */ pin: boolean; base: Design; second: 'names' | 'date' | 'both'; room: string }
const COLOURS: Record<string, [string, string][]> = {
  winnipesaukee: [['slate', 'Slate blue'], ['pine', 'Pine green'], ['sepia', 'Sepia']], squam: [['sepia', 'Sepia'], ['slate', 'Slate blue'], ['pine', 'Pine green']], ozarks: [['pine', 'Pine green'], ['slate', 'Slate blue'], ['sepia', 'Sepia']], moosehead: [['pine', 'Pine green'], ['slate', 'Slate blue'], ['sepia', 'Sepia']],
  tahoe: [['slate', 'Slate'], ['larch', 'Larch'], ['redrock', 'Red rock']], 'cape-cod': [['tideline', 'Bay blue'], ['slate', 'Slate blue'], ['apricot', 'Deep teal']], 'mount-washington': [['sepia', 'Sepia'], ['cyanotype', 'Blueprint']], corner: [['gilt', 'Gilt'], ['oxblood', 'Oxblood'], ['proof', 'Black and red']],
  moon: [['loganberry', 'Berry'], ['lido', 'Coral and navy'], ['lamplight', 'Midnight']], 'two-homes': [['pine', 'Pine and clay'], ['heather', 'Heather'], ['slate', 'Slate']], 'front-door': [['oat', 'Oat'], ['pine', 'Pine'], ['slate', 'Slate']], 'three-addresses': [['heather', 'Heather'], ['oat', 'Oat'], ['slate', 'Slate']],
};
const EXTRA: Record<string, { second: Product['second']; room: string; pin?: boolean; mark?: LL & { style: 'house' | 'dock' | 'dot' } }> = {
  winnipesaukee: { second: 'names', room: 'cabin', pin: true }, squam: { second: 'names', room: 'cabin', pin: true }, ozarks: { second: 'names', room: 'cabin', pin: true, mark: { lat: 38.1335, lon: -92.7135, style: 'dot' } }, moosehead: { second: 'names', room: 'cabin', pin: true }, tahoe: { second: 'names', room: 'sofa' }, 'cape-cod': { second: 'names', room: 'desk', pin: true },
  'mount-washington': { second: 'both', room: 'sofa' }, corner: { second: 'both', room: 'night' }, moon: { second: 'both', room: 'night' }, 'two-homes': { second: 'both', room: 'sofa' }, 'front-door': { second: 'both', room: 'desk' }, 'three-addresses': { second: 'names', room: 'desk' },
};
export const PRODUCTS: Product[] = (raw as any[]).map(p => { const x = EXTRA[p.id], d = designs[`../../collection/designs/${p.design}.json`], base = normaliseDesign(x.mark ? { ...d, markers: [{ ...x.mark, label: '' }], spot: { lat: x.mark.lat, lon: x.mark.lon } } : d); return { ...p, palettes: COLOURS[p.id], pin: !!x.pin, second: x.second, room: x.room, base }; });
export const byId = (id: string) => PRODUCTS.find(p => p.id === id);
export const GROUPS: { name: Group; slug: string; line: string }[] = [
  { name: 'Lakes and cabins', slug: 'lakes', line: 'Real shorelines, down to the small islands, with your house or dock marked.' },
  { name: 'Two people', slug: 'two-people', line: 'The corner, the night, the three places. Made from the streets where it happened.' },
  { name: 'Homes', slug: 'homes', line: 'For a first night with no furniture, or parents who moved four times.' },
  { name: 'Mountains', slug: 'mountains', line: 'Survey heights drawn as pen strokes. For the day you stood on top.' },
];
export const MAX_LINE = 40;
export const SIZES_TALL = [['11x14', '11 × 14 in'], ['16x20', '16 × 20 in'], ['18x24', '18 × 24 in'], ['24x36', '24 × 36 in']] as const;
export const SIZES_SQUARE = [['12x12', '12 × 12 in'], ['16x16', '16 × 16 in'], ['20x20', '20 × 20 in']] as const;
export const squareOnly = (p: Product) => /^(\d+)x\1$/.test(p.base.size);
export const sizesFor = (p: Product) => (squareOnly(p) ? SIZES_SQUARE : SIZES_TALL);
/** What a visitor has asked for. */
export interface Choice { product: string; title: string; names: string; date: string; palette: string; size: string; at: string; note: string }
export const start = (p: Product): Choice => ({ product: p.id, title: p.base.title, names: p.base.inscription, date: p.base.date, palette: p.palettes[0][0], size: p.base.size, at: '', note: '' });
export function designFor(c: Choice): Design {
  const p = byId(c.product)!, at = p.pin ? readPosition(c.at) : null, d: Design = { ...p.base, title: c.title.trim(), inscription: c.names.trim(), date: c.date, palette: c.palette, size: c.size }; if (at && p.base.markers.length) {
    // the printed coordinates come from `spot`, so it moves with the mark; a sheet that is centred on the spot is shifted back so that the picture stays still
    d.markers = [{ ...p.base.markers[0], ...at }]; d.spot = at; if (d.lview.on === 'spot') { const [x, y] = localFrame(at).fwd(p.base.spot); d.lview = { ...d.lview, cx: d.lview.cx + x, cy: d.lview.cy + y }; }
  } return d;
}
/** Where on Earth a point of the drawn sheet is; x and y in mm from the top left corner. */
export function pointOn(s: Scene, x: number, y: number): LL | null { const v = s.view, o = s.origin; if (!v || !o) return null; const k = v.span / v.w; return localFrame(o).inv(v.cx + (x - v.px) * k, v.cy - (y - v.py) * k); }
export function onSheet(s: Scene, at: LL): [number, number] | null { const v = s.view, o = s.origin; if (!v || !o) return null; const k = v.span / v.w, [x, y] = localFrame(o).fwd(at); return [v.px + (x - v.cx) / k, v.py - (y - v.cy) / k]; }
const MANY = ['overlap', 'throughline'];
/** The order as the workshop's own tool reads it: the design, the size, the file kinds and a bleed for the printer. A pasted position takes the drawing there; a street address stays in `asks` for a person to look up. */
export function orderFor(id: string, c: Choice): Order { const p = byId(c.product)!, there = readPosition(c.at), d = designFor(c); return { id, design: there && !p.pin && !MANY.includes(d.comp) ? moveTo(d, there) : d, bleed: '1/8in', formats: ['pdf', 'png'] }; }
export const needsLookup = (c: Choice) => !!c.at.trim() && (!readPosition(c.at) || MANY.includes(byId(c.product)!.base.comp));
