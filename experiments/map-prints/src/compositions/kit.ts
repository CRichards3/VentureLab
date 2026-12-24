import { Path, fill, stroke, group, type Scene, type SceneNode } from '../engine/scene';
import { sizeById } from '../engine/units';
import { paletteById, type Palette } from '../engine/palettes';
import { typeById, type TypeSet } from '../engine/types';
import { capRatio, fitSize, measure, textNode, wrap, type FontKey, type TextOpts } from '../engine/text';
import { creditLines, type Source } from '../engine/credits';
import type { Feature } from '../data/bin';
import type { Design } from './design';

export { Path, fill, stroke, group };
export class Kit {
  W: number; H: number; k: number; p: Palette; t: TypeSet; nodes: SceneNode[] = []; m: number; notes: string[] = []; credits: string[] = [];
  constructor(public d: Design, public background?: string) {
    const s = sizeById(d.size); this.W = s.w; this.H = s.h; this.k = s.w / 304.8; this.p = paletteById(d.palette); this.t = typeById(d.type); this.m = this.W * 0.065;
  }
  /** line width given at 12×16 in, scaled with the sheet, never thinner than a printer can hold */
  lw(mm: number, min = 0.1) { return Math.max(mm * this.k, min); }
  push(...n: SceneNode[]) { this.nodes.push(...n); }
  cased(s: string) { return this.t.caps ? s.toLocaleUpperCase() : s; }
  text(s: string, color: string, font: FontKey, o: Omit<TextOpts, 'font'>, into: SceneNode[] = this.nodes, role: 'title' | 'text' | 'credit' = 'text') { if (s.trim()) into.push(textNode(s, color, { font, ...o }, role)); }
  /** display line fitted to a width; y is the baseline. Returns cap height used. */
  title(s: string, color: string, x: number, y: number, width: number, maxEm: number, align: 'left' | 'center' | 'right' = 'left', into = this.nodes) {
    const c = this.cased(s), em = fitSize(c, this.t.display, width, maxEm, this.t.displayTrack);
    this.text(c, color, this.t.display, { size: em, x, y, align, track: this.t.displayTrack }, into, 'title'); return em * capRatio(this.t.display);
  }
  /** Breaks a title over 1–3 lines and sets it as large as the box allows. Returns ink top and bottom (descenders included). */
  titleBlock(s: string, color: string, x: number, y: number, w: number, h: number, o: { anchor?: 'top' | 'bottom'; align?: 'left' | 'right' | 'center'; max?: number; maxLines?: number; /** an extra line must win by this factor */ bias?: number } = {}, into = this.nodes) {
    const c = this.cased(s.trim()); if (!c) return { top: y, bottom: y, em: 0 }; const f = this.t.display, tr = this.t.displayTrack, cr = capRatio(f), words = c.split(/\s+/); let bestL = [c], bestEm = 0;
    const desc = (l: string) => (/[gjpqyçş,;Q]/.test(l) ? 0.24 : 0.02), pitch = (this.t.caps ? 1.16 : 1.36) * cr;
    const tryL = (ls: string[]) => { const em = Math.min(o.max ?? 1e9, ...ls.map(l => w / measure(l, f, 1, tr)), h / (cr + pitch * (ls.length - 1) + desc(ls[ls.length - 1]))); if (em > bestEm * (bestEm ? o.bias ?? 1.04 : 1)) { bestEm = em; bestL = ls; } };
    const rec = (i: number, ls: string[], left: number) => { if (left === 1) return tryL([...ls, words.slice(i).join(' ')]); for (let j = i + 1; j <= words.length - left + 1; j++) rec(j, [...ls, words.slice(i, j).join(' ')], left - 1); };
    for (let n = 1; n <= Math.min(o.maxLines ?? 3, words.length); n++) rec(0, [], n);
    const n = bestL.length, bottomD = desc(bestL[n - 1]) * bestEm, first = o.anchor === 'bottom' ? y - bottomD - pitch * bestEm * (n - 1) : y + cr * bestEm;
    bestL.forEach((l, i) => this.text(l, color, f, { size: bestEm, x, y: first + i * pitch * bestEm, align: o.align, track: tr }, into, 'title'));
    return { top: first - cr * bestEm, bottom: first + pitch * bestEm * (n - 1) + bottomD, em: bestEm };
  }
  titleCap(s: string, width: number, maxEm: number) { return fitSize(this.cased(s), this.t.display, width, maxEm, this.t.displayTrack) * capRatio(this.t.display); }
  /** body size in mm at 12×16, floor of 5.5 pt */
  bs(mm: number) { return Math.max(mm * this.k * this.t.bodyScale, 1.95); }
  body(s: string, color: string, x: number, y: number, mm = 4, o: Partial<TextOpts> & { font?: FontKey; width?: number } = {}, into = this.nodes) {
    const font = o.font ?? this.t.body, tr = this.t.bodyTrack; let size = this.bs(mm); if (o.width) size = fitSize(s, font, o.width, size, tr);
    this.text(s, color, font, { size, x, y, track: tr, align: o.align, rotate: o.rotate }, into); return size;
  }
  bodyWidth(s: string, mm: number, font = this.t.body) { return measure(s, font, this.bs(mm), this.t.bodyTrack); }
  wrapBody(s: string, mm: number, width: number, font = this.t.body) { return wrap(s, font, this.bs(mm), width, this.t.bodyTrack); }
  /** Source credit: part of the art, always outlined, always inside the trim. */
  credit(sources: Source[], color: string, x: number, y: number, o: { align?: 'left' | 'right' | 'center'; rotate?: number; width?: number } = {}, into = this.nodes) {
    this.credits = creditLines(sources); const s = this.credits.join('  ·  '), base = Math.max(1.85, 2.05 * this.k), maxW = o.width ?? this.W - 2 * this.m;
    const lines = wrap(s, 'barlow', base, maxW, 0.02); const lh = base * 1.25;
    lines.forEach((l, i) => this.text(l, color, 'barlow', { size: base, x: o.rotate ? x : x, y: y - (lines.length - 1 - i) * lh, align: o.align, rotate: o.rotate, track: 0.02 }, into, 'credit'));
    return lines.length * lh;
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
export function flat(view: { cx: number; cy: number; span: number }, W: number, px: number, py: number) {
  const s = W / view.span; const f: Proj = (x, y) => [px + (x - view.cx) * s, py - (y - view.cy) * s];
  const world = (b: Box): Box => ({ x0: view.cx + (b.x0 - px) / s, x1: view.cx + (b.x1 - px) / s, y0: view.cy - (b.y1 - py) / s, y1: view.cy - (b.y0 - py) / s });
  return { f, s, world, view: { cx: view.cx, cy: view.cy, span: view.span, px, py }, inv: (x: number, y: number): [number, number] => [view.cx + (x - px) / s, view.cy - (y - py) / s] };
}
/** Keeps the whole sheet (bleed included) inside the baked data: limits the span first, then slides the centre. py = where the view centre sits, as a fraction of H. */
export function clampView(v: { cx: number; cy: number; span: number }, data: { hx: number; hy: number }, W: number, H: number, py = 0.5) {
  const pad = 6.5, up = H * py + pad, down = H * (1 - py) + pad, span = Math.min(v.span, (2 * data.hx * W) / (W + 2 * pad), (2 * data.hy * W) / (H + 2 * pad)), mpp = span / W, hw = (W / 2 + pad) * mpp;
  return { span, cx: Math.max(-data.hx + hw, Math.min(data.hx - hw, v.cx)), cy: Math.max(-data.hy + down * mpp, Math.min(data.hy - up * mpp, v.cy)) };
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
