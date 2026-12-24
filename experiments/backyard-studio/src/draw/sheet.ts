import type { Check } from '../engine/checks';
import type { Item, Pt, Side, Site } from '../engine/types';
import { edgeSeg, houseToYard, sideLength, toWorld } from '../engine/geometry';
import { clear, ftIn } from '../engine/format';
import { tags } from '../engine/quantities';
import { isSurface } from '../engine/surfaces';
import { GROUND, HAIR, INK, INK2, MARIGOLD, SHEET, TURF, WASH } from './palette';
import { box, ell, line, place, poly, rng, type Cmd, type Prim } from './prims';
import { drawOrder, symbolCached } from './symbols';

const P = (d: Cmd[], o: Partial<Extract<Prim, { t: 'path' }>> = {}): Prim => ({ t: 'path', d, ...o });
export const HOUSE_OUT = 4;
/** margin around the yard on the sheet, in feet */
export const MARGIN = 5.5;

/** Existing ground, house, fences, door. Everything the homeowner measured rather than designed. */
export function basePrims(site: Site): Prim[] {
  const { width: W, depth: D, house: h } = site, out: Prim[] = [];
  out.push(P(box(0, 0, W, D), { fill: TURF }));
  // turf ticks thin out toward the middle of the yard, the way a drafter would shade it
  const r = rng(`g${W}x${D}`), t: Cmd[] = [];
  for (let i = 0, n = Math.min(1500, Math.round(W * D * 0.75)); i < n; i++) {
    const x = 0.2 + r() * (W - 0.4), y = 0.5 + r() * (D - 0.6), edge = Math.min(x, y, W - x, D - y) / (Math.min(W, D) / 2);
    if (r() < edge * 0.85) continue;
    const s = 0.16 + r() * 0.16;
    t.push(['M', x, y], ['L', x - s * 0.4, y - s], ['M', x, y], ['L', x + s * 0.45, y - s * 0.9]);
  }
  out.push(P(t, { stroke: '#8fac8a', w: 0.05, cap: 'round' }));
  // property outline
  out.push(P(box(0, 0, W, D), { stroke: INK, w: 0.1, dash: [1.6, 0.35, 0.25, 0.35] }));
  for (const s of ['top', 'bottom', 'left', 'right'] as Side[]) if (site.fences[s]) out.push(...fence(site, s));
  // house
  const H = (u: number, v: number) => houseToYard(site, u, v);
  const quad = (u0: number, v0: number, u1: number, v1: number) => poly([H(u0, v0), H(u1, v0), H(u1, v1), H(u0, v1)]);
  const u0 = h.start, u1 = h.start + h.length, v1 = h.projection, v0 = -HOUSE_OUT;
  out.push(P(quad(u0, v0, u1, v1), { fill: WASH.house }));
  const hatch: Cmd[] = [], dep = v1 - v0;
  for (let k = u0 - dep; k < u1; k += 0.9) {
    const a = Math.max(u0, k), b = Math.min(u1, k + dep);
    if (b > a) { const p = H(a, v0 + (a - k)), q = H(b, v0 + (b - k)); hatch.push(...line(p.x, p.y, q.x, q.y)); }
  }
  out.push(P(hatch, { stroke: INK2, w: 0.05 }));
  const wall = 0.55;
  out.push(P([...quad(u0, v1 - wall, u1, v1), ...quad(u0, v0, u0 + wall, v1), ...quad(u1 - wall, v0, u1, v1)], { fill: INK }));
  // door opening and swing
  const c = u0 + h.door, dw = 1.5, a0 = Math.max(u0 + wall, c - dw), a1 = Math.min(u1 - wall, c + dw);
  out.push(P(quad(a0, v1 - wall - 0.02, a1, v1 + 0.02), { fill: SHEET }));
  return out;
}

/** Door leaf and swing, drawn over whatever paving is outside the door. */
export function doorPrims(site: Site): Prim[] {
  const h = site.house, v1 = h.projection, H = (u: number, v: number) => houseToYard(site, u, v);
  const c = h.start + h.door, a0 = Math.max(h.start + 0.55, c - 1.5), a1 = Math.min(h.start + h.length - 0.55, c + 1.5), out: Prim[] = [];
  const A = H(a0, v1), B = H(a0, v1 + (a1 - a0)), C = H(a1, v1), k = 0.5523 * (a1 - a0);
  const c1 = H(a0 + k, v1 + (a1 - a0)), c2 = H(a1, v1 + k);
  out.push(P([['M', A.x, A.y], ['L', B.x, B.y]], { stroke: INK, w: 0.12 }), P([['M', B.x, B.y], ['C', c1.x, c1.y, c2.x, c2.y, C.x, C.y]], { stroke: INK2, w: 0.05, dash: [0.3, 0.2] }));
  return out;
}

function fence(site: Site, s: Side): Prim[] {
  const [a, b] = edgeSeg(site, s), L = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / L, uy = (b.y - a.y) / L;
  const n = Math.max(1, Math.round(L / 8)), d: Cmd[] = [];
  for (let i = 0; i <= n; i++) { const x = a.x + (ux * L * i) / n, y = a.y + (uy * L * i) / n; d.push(...box(x - 0.2, y - 0.2, 0.4, 0.4)); }
  return [P(line(a.x, a.y, b.x, b.y), { stroke: INK, w: 0.16 }), P(d, { fill: INK })];
}

export function itemPrims(it: Item): Prim[] { return place(symbolCached(it), it.x, it.y, it.rot); }

/** dimension line with drafting ticks */
export function dim(a: Pt, b: Pt, label: string, size: number, color = INK, off = 0, halo?: string): Prim[] {
  const L = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, nx = -uy, ny = ux, k = size * 0.35;
  const A = { x: a.x + nx * off, y: a.y + ny * off }, B = { x: b.x + nx * off, y: b.y + ny * off };
  let ang = (Math.atan2(uy, ux) * 180) / Math.PI;
  if (ang > 89.9 || ang <= -90.1) ang -= 180;
  const up = { x: Math.sin((ang * Math.PI) / 180), y: -Math.cos((ang * Math.PI) / 180) };
  const tick = (p: Pt) => line(p.x - (ux + nx) * k, p.y - (uy + ny) * k, p.x + (ux + nx) * k, p.y + (uy + ny) * k);
  return [
    P([...line(A.x, A.y, B.x, B.y), ...tick(A), ...tick(B), ...(off ? [...line(a.x + nx * off * 0.3, a.y + ny * off * 0.3, a.x + nx * off * 1.25, a.y + ny * off * 1.25), ...line(b.x + nx * off * 0.3, b.y + ny * off * 0.3, b.x + nx * off * 1.25, b.y + ny * off * 1.25)] : [])], { stroke: color, w: size * 0.07 }),
    { t: 'text', x: (A.x + B.x) / 2 + up.x * size * 0.42, y: (A.y + B.y) / 2 + up.y * size * 0.42, s: label, size, font: 'mono', fill: INK, anchor: 'middle', rot: ang, halo },
  ];
}

export function overallDims(site: Site, size = 1.1): Prim[] {
  const { width: W, depth: D } = site, side = site.house.side, out: Prim[] = [];
  const farX = side === 'bottom' ? 'top' : 'bottom', farY = side === 'left' ? 'right' : 'left';
  const y = farX === 'bottom' ? D : 0, x = farY === 'left' ? 0 : W;
  out.push(...dim({ x: 0, y }, { x: W, y }, ftIn(W), size, INK, farX === 'bottom' ? 2.2 : -2.2));
  out.push(...dim({ x, y: 0 }, { x, y: D }, ftIn(D), size, INK, farY === 'left' ? 2.2 : -2.2));
  return out;
}

export function northArrow(x: number, y: number, r: number, topBearing: number): Prim[] {
  // topBearing: compass bearing of "up" on the sheet, so north sits at -topBearing
  const g: Prim[] = [P(ell(0, 0, r), { stroke: INK, w: r * 0.05 }), P(poly([{ x: 0, y: -r * 1.25 }, { x: r * 0.42, y: r * 0.62 }, { x: 0, y: r * 0.3 }]), { fill: INK }), P(poly([{ x: 0, y: -r * 1.25 }, { x: -r * 0.42, y: r * 0.62 }, { x: 0, y: r * 0.3 }]), { fill: SHEET, stroke: INK, w: r * 0.05 })];
  const a = (-topBearing * Math.PI) / 180;
  return [...place(g, x, y, -topBearing), { t: 'text', x: x + Math.sin(a) * r * 1.75, y: y - Math.cos(a) * r * 1.75 + r * 0.25, s: 'N', size: r * 0.8, font: 'bold', fill: INK, anchor: 'middle' }];
}

export function scaleBar(x: number, y: number, size = 1): Prim[] {
  const out: Prim[] = [], h = size * 0.35;
  [[0, 2], [2, 4], [4, 10], [10, 20]].forEach(([a, b], i) => out.push(P(box(x + a, y - h, b - a, h), { fill: i % 2 ? SHEET : INK, stroke: INK, w: size * 0.06 })));
  for (const n of [0, 4, 10, 20]) out.push({ t: 'text', x: x + n, y: y - h - size * 0.3, s: n === 20 ? '20 ft' : String(n), size: size * 0.85, font: 'mono', fill: INK, anchor: 'middle' });
  return out;
}

/** Tag bubbles (P1, F1 ...). Chairs are tagged once per group, and bubbles dodge each other. */
export function tagPrims(items: Item[], size = 1, all = false): Prim[] {
  const t = tags(items), out: Prim[] = [], seen = new Set<string>(), placed: (Pt & { r: number })[] = [];
  const blockers = items.filter((o) => o.kind === 'dining' || o.kind === 'seating' || o.kind === 'firepit');
  for (const it of [...items].sort((a, b) => TAG_RANK[a.kind] - TAG_RANK[b.kind])) {
    if (it.kind === 'seating' && !all) { const g = it.group ?? it.id; if (seen.has(g)) continue; seen.add(g); }
    const s = t.get(it.id)!, r = size * (0.62 + s.length * 0.16);
    const cost = (p: Pt) => placed.reduce((c, q) => c + Math.max(0, r + q.r + 0.1 - Math.hypot(p.x - q.x, p.y - q.y)) * 10, 0)
      + (isSurface(it) ? blockers.reduce((c, o) => c + Math.max(0, r + Math.max(o.w, o.h) / 2 - Math.hypot(p.x - o.x, p.y - o.y)), 0) : 0);
    let p = tagSpots(it, r)[0], best = Infinity;
    for (const q of tagSpots(it, r)) { const c = cost(q); if (c < best - 0.01) { best = c; p = q; } }
    placed.push({ ...p, r });
    out.push(P(ell(p.x, p.y, r), { fill: SHEET, stroke: INK, w: size * 0.08 }), { t: 'text', x: p.x, y: p.y + size * 0.31, s, size: size * 0.95, font: 'mono', fill: INK, anchor: 'middle' });
  }
  return out;
}
const TAG_RANK: Record<Item['kind'], number> = { firepit: 0, dining: 1, seating: 2, patio: 3, path: 4, pergola: 5, tree: 6, bed: 7, lawn: 8 };
function tagSpots(it: Item, r: number): Pt[] {
  const at = (fx: number, fy: number, pad = r + 0.25): Pt => toWorld(it, { x: Math.sign(fx) * Math.max(0, Math.abs(fx) * it.w / 2 - (Math.abs(fx) === 1 ? pad : 0)), y: Math.sign(fy) * Math.max(0, Math.abs(fy) * it.h / 2 - (Math.abs(fy) === 1 ? pad : 0)) });
  if (it.kind === 'firepit') return [45, 135, -45, -135, 0, 180].map((a) => { const t = (a * Math.PI) / 180, d = it.w / 2 + r + 0.15; return { x: it.x + Math.cos(t) * d, y: it.y - Math.sin(t) * d }; });
  if (it.kind === 'tree') return [at(0.45, 0.5), at(-0.45, 0.5), at(0.45, -0.5)];
  if (it.kind === 'patio' && it.shape === 'ellipse') return [[-0.62, -0.5], [0.62, -0.5], [0.62, 0.55], [-0.62, 0.55], [0, 0.75], [0, 0]].map(([a, b]) => at(a, b));
  if (it.kind === 'patio') return [at(1, 1), at(-1, 1), at(1, -1), at(-1, -1), at(0, 1), at(0, 0)];
  if (it.kind === 'path' || it.kind === 'bed' || it.kind === 'lawn' || it.kind === 'pergola') return [at(0, 0), at(it.w > it.h ? 0.5 : 0, it.w > it.h ? 0 : 0.5), at(it.w > it.h ? -0.5 : 0, it.w > it.h ? 0 : -0.5)];
  return [{ x: it.x, y: it.y }];
}

/** Red-pen layer: failing checks as marigold dimension lines. */
export function checkPrims(checks: Check[], size = 1): Prim[] {
  const out: Prim[] = [];
  for (const c of checks) {
    if (!c.line || c.measured === undefined) continue;
    if (c.level === 'ok') { out.push(...dim(c.line[0], c.line[1], clear(c.measured), size * 1.15, INK, 0, SHEET)); continue; }
    out.push(P(line(c.line[0].x, c.line[0].y, c.line[1].x, c.line[1].y), { stroke: MARIGOLD, w: size * 0.34, cap: 'round' }));
    out.push(...dim(c.line[0], c.line[1], clear(c.measured), size * 1.15, INK, 0, '#ffd98a'));
  }
  return out;
}

export interface SheetOpts { tags?: boolean; dims?: boolean; checks?: Check[]; route?: Pt[][]; textSize?: number }
export function planPrims(site: Site, items: Item[], o: SheetOpts = {}): Prim[] {
  const s = o.textSize ?? Math.max(1, Math.max(site.width, site.depth) / 48);
  const out: Prim[] = [...basePrims(site)];
  const order = drawOrder(items), ground = order.filter(isSurface), above = order.filter((i) => !isSurface(i));
  for (const it of ground) out.push(...itemPrims(it));
  out.push(...doorPrims(site));
  for (const it of above) out.push(...itemPrims(it));
  for (const r of o.route ?? []) out.push(P(poly(r, false), { stroke: INK, w: 0.12, dash: [0.5, 0.4], cap: 'round' }));
  if (o.dims !== false) out.push(...overallDims(site, s * 1.1));
  if (o.tags) out.push(...tagPrims(items, s));
  if (o.checks) out.push(...checkPrims(o.checks, s));
  return out;
}

/** Sheet extents in feet, including house band, dimension strings and the title strip below. */
export function sheetBox(site: Site, foot = 5.5) { return { x: -MARGIN, y: -MARGIN, w: site.width + 2 * MARGIN, h: site.depth + 2 * MARGIN + foot }; }
export const sheetFoot = (site: Site): Prim[] => {
  const b = sheetBox(site), y = b.y + b.h - 1.2;
  return [...scaleBar(0, y, 1.1), ...northArrow(Math.min(site.width - 2, 25.5), y - 2.3, 1.4, site.northDeg)];
};
export { GROUND, HAIR, sideLength };
