import type { Item, Material, Pt } from '../engine/types';
import { chairLayout, clipConvex, ellipsePoly, inPoly, polyArea, rectPoly } from '../engine/geometry';
import { box, ell, line, place, poly, rng, smooth, type Cmd, type Prim } from './prims';
import { HAIR, INK, INK2, WASH } from './palette';

const P = (d: Cmd[], o: Partial<Extract<Prim, { t: 'path' }>> = {}): Prim => ({ t: 'path', d, ...o });
const outline = (it: Item): Pt[] => (it.shape === 'ellipse' ? ellipsePoly(0, 0, it.w, it.h) : rectPoly(0, 0, it.w, it.h));
const edgeCmds = (it: Item, inset = 0): Cmd[] => (it.shape === 'ellipse' ? ell(0, 0, it.w / 2 - inset, it.h / 2 - inset) : box(-it.w / 2 + inset, -it.h / 2 + inset, it.w - 2 * inset, it.h - 2 * inset));

/** Drafting-pen rectangle: strokes run a little past the corners. */
function draftedEdge(it: Item, w: number, seed: string): Prim[] {
  if (it.shape === 'ellipse') return [P(ell(0, 0, it.w / 2, it.h / 2), { stroke: INK, w })];
  const r = rng(seed + 'edge'), a = it.w / 2, b = it.h / 2, o = () => 0.12 + r() * 0.22;
  return [P([...line(-a - o(), -b, a + o(), -b), ...line(a, -b - o(), a, b + o()), ...line(a + o(), b, -a - o(), b), ...line(-a, b + o(), -a, -b - o())], { stroke: INK, w, cap: 'round' })];
}

/** line segments kept only inside the shape */
function clipLine(x1: number, y1: number, x2: number, y2: number, it: Item): Cmd[] {
  if (it.shape !== 'ellipse') {
    const a = it.w / 2, b = it.h / 2;
    if (y1 === y2) { const s = Math.max(-a, Math.min(x1, x2)), e = Math.min(a, Math.max(x1, x2)); return e > s && Math.abs(y1) < b ? line(s, y1, e, y1) : []; }
    const s = Math.max(-b, Math.min(y1, y2)), e = Math.min(b, Math.max(y1, y2)); return e > s && Math.abs(x1) < a ? line(x1, s, x1, e) : [];
  }
  const a = it.w / 2 - 0.02, b = it.h / 2 - 0.02;
  if (y1 === y2) { if (Math.abs(y1) >= b) return []; const h = a * Math.sqrt(1 - (y1 / b) ** 2), s = Math.max(-h, Math.min(x1, x2)), e = Math.min(h, Math.max(x1, x2)); return e > s ? line(s, y1, e, y1) : []; }
  if (Math.abs(x1) >= a) return [];
  const h = b * Math.sqrt(1 - (x1 / a) ** 2), s = Math.max(-h, Math.min(y1, y2)), e = Math.min(h, Math.max(y1, y2)); return e > s ? line(x1, s, x1, e) : [];
}

function pavers(it: Item): Prim[] {
  // soldier course round the outside, running bond within; unit size grows on very large areas to keep the drawing readable
  const area = it.w * it.h, uw = area > 1400 ? 3 : area > 500 ? 2 : 1.5, uh = uw / 2;
  const d: Cmd[] = [];
  const a = it.w / 2, b = it.h / 2;
  for (let y = -b + uh, r = 0; y < b + uh; y += uh, r++) {
    d.push(...clipLine(-a, y, a, y, it));
    for (let x = -a + (r % 2 ? uw / 2 : uw); x < a; x += uw) d.push(...clipLine(x, y - uh, x, y, it));
  }
  const r = rng(it.id + 'pav'), tint: Cmd[] = [], win = outline(it);
  const n = Math.min(90, Math.round(area / 9));
  for (let i = 0; i < n; i++) {
    const row = Math.floor(r() * (it.h / uh)), col = Math.floor(r() * (it.w / uw));
    const x = -a + col * uw + (row % 2 ? -uw / 2 : 0), y = -b + row * uh;
    const c = clipConvex([{ x, y }, { x: x + uw, y }, { x: x + uw, y: y + uh }, { x, y: y + uh }], win);
    if (c.length > 2 && polyArea(c) > 0.2) tint.push(...poly(c));
  }
  return [P(tint, { fill: '#cfd2c5', op: 0.55 }), P(d, { stroke: HAIR, w: 0.045 })];
}

function flagstone(it: Item): Prim[] {
  const s = it.w * it.h > 900 ? 3.4 : 2.3, r = rng(it.id + 'flag'), a = it.w / 2, b = it.h / 2;
  const nx = Math.ceil(it.w / s) + 1, ny = Math.ceil(it.h / s) + 1;
  const g: Pt[][] = [];
  for (let j = 0; j <= ny; j++) { g.push([]); for (let i = 0; i <= nx; i++) g[j].push({ x: -a - s / 2 + i * s + (j % 2) * s * 0.45 + (r() - 0.5) * s * 0.55, y: -b - s / 2 + j * s + (r() - 0.5) * s * 0.55 }); }
  const win = outline(it), light: Cmd[] = [], dark: Cmd[] = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const q = [g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]];
    const cx = (q[0].x + q[1].x + q[2].x + q[3].x) / 4, cy = (q[0].y + q[1].y + q[2].y + q[3].y) / 4;
    const shrunk = q.map((p) => ({ x: cx + (p.x - cx) * 0.93, y: cy + (p.y - cy) * 0.93 }));
    const c = clipConvex(shrunk, win);
    if (c.length > 2) (r() > 0.6 ? dark : light).push(...poly(c));
  }
  return [P(light, { fill: '#e6eae6', stroke: INK2, w: 0.05 }), P(dark, { fill: '#cdd5d0', stroke: INK2, w: 0.05 })];
}

function dots(it: Item, per: number, max: number, size: [number, number], seed: string): Cmd[] {
  const r = rng(it.id + seed), n = Math.min(max, Math.round(it.w * it.h * per)), d: Cmd[] = [], win = outline(it);
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * it.w, y = (r() - 0.5) * it.h, s = size[0] + r() * (size[1] - size[0]);
    if (it.shape === 'ellipse' ? !inPoly({ x: x * 1.03, y: y * 1.03 }, win) : false) continue;
    d.push(['M', x, y], ['L', x + s, y + s * 0.4]);
  }
  return d;
}
function gravel(it: Item): Prim[] {
  const r = rng(it.id + 'peb'), win = outline(it), d: Cmd[] = [], n = Math.min(170, Math.round(it.w * it.h * 0.55));
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * (it.w - 0.5), y = (r() - 0.5) * (it.h - 0.5), s = 0.1 + r() * 0.13;
    if (!inPoly({ x: x * 1.06, y: y * 1.06 }, win)) continue;
    d.push(...ell(x, y, s, s * 0.75));
  }
  return [P(dots(it, 5, 1500, [0.03, 0.05], 'g'), { stroke: INK2, w: 0.09, cap: 'round' }), P(d, { stroke: INK2, w: 0.04, fill: '#f3f2e9' })];
}
function concrete(it: Item): Prim[] {
  const joints: Cmd[] = [], nx = Math.max(1, Math.round(it.w / 8)), ny = Math.max(1, Math.round(it.h / 8));
  for (let i = 1; i < nx; i++) { const x = -it.w / 2 + (it.w * i) / nx; joints.push(...clipLine(x, -it.h / 2, x, it.h / 2, it)); }
  for (let j = 1; j < ny; j++) { const y = -it.h / 2 + (it.h * j) / ny; joints.push(...clipLine(-it.w / 2, y, it.w / 2, y, it)); }
  const tri = rng(it.id + 'tri'), t: Cmd[] = [], win = outline(it);
  for (let i = 0, n = Math.min(70, Math.round((it.w * it.h) / 7)); i < n; i++) {
    const x = (tri() - 0.5) * (it.w - 0.8), y = (tri() - 0.5) * (it.h - 0.8), s = 0.13 + tri() * 0.12;
    if (inPoly({ x: x * 1.07, y: y * 1.07 }, win)) t.push(...poly([{ x, y: y - s }, { x: x + s, y: y + s * 0.7 }, { x: x - s, y: y + s * 0.6 }]));
  }
  return [P(dots(it, 1.4, 500, [0.02, 0.05], 'c'), { stroke: HAIR, w: 0.08, cap: 'round' }), P(t, { stroke: HAIR, w: 0.045 }), P(joints, { stroke: INK2, w: 0.06 })];
}
const SURF: Record<Material, (i: Item) => Prim[]> = { pavers, flagstone, gravel, concrete };

function shrub(x: number, y: number, r: number, kind: number, rand: () => number): Prim[] {
  if (kind === 0) { // mounded shrub: scalloped ring
    const n = 9, pts: Pt[] = [];
    for (let i = 0; i < n * 2; i++) { const t = (i / (n * 2)) * Math.PI * 2, q = r * (i % 2 ? 0.86 : 1.04); pts.push({ x: x + Math.cos(t) * q, y: y + Math.sin(t) * q }); }
    return [P(smooth(pts), { fill: '#a3c19d', stroke: INK, w: 0.06 }), P(ell(x, y, 0.07), { fill: INK })];
  }
  if (kind === 1) { // ornamental grass: radiating strokes
    const d: Cmd[] = [], n = 13, o = rand() * 6;
    for (let i = 0; i < n; i++) { const t = o + (i / n) * Math.PI * 2, q = r * (0.72 + rand() * 0.38); d.push(['M', x + Math.cos(t) * 0.08, y + Math.sin(t) * 0.08], ['L', x + Math.cos(t) * q, y + Math.sin(t) * q]); }
    return [P(ell(x, y, r * 0.85), { fill: '#cddcab', op: 0.8 }), P(d, { stroke: INK, w: 0.05, cap: 'round' })];
  }
  // perennial drift: ring of small circles
  const d: Cmd[] = [], n = 5, o = rand() * 6;
  for (let i = 0; i < n; i++) { const t = o + (i / n) * Math.PI * 2; d.push(...ell(x + Math.cos(t) * r * 0.55, y + Math.sin(t) * r * 0.55, r * 0.36)); }
  return [P(d, { fill: '#dbe7cf', stroke: INK2, w: 0.05 }), P(ell(x, y, r * 0.2), { fill: INK2 })];
}

function bed(it: Item): Prim[] {
  const out: Prim[] = [P(edgeCmds(it), { fill: WASH.bed }), P(dots(it, 2.2, 700, [0.02, 0.06], 'mulch'), { stroke: '#6f8f78', w: 0.07, cap: 'round' })];
  const r = rng(it.id + 'bed'), win = outline(it), put: { x: number; y: number; r: number }[] = [];
  const base = Math.min(1.25, Math.max(0.55, Math.min(it.w, it.h) * 0.3));
  const shapes: Prim[] = [];
  let kind = 0, run = 0;
  for (let i = 0; i < Math.min(1400, it.w * it.h * 6) && put.length < 90; i++) {
    const s = base * (0.6 + r() * 0.5), x = (r() - 0.5) * (it.w - 2 * s), y = (r() - 0.5) * (it.h - 2 * s);
    if (it.shape === 'ellipse' && !inPoly({ x: x * (1 + s / it.w * 2), y: y * (1 + s / it.h * 2) }, win)) continue;
    if (put.some((q) => Math.hypot(q.x - x, q.y - y) < (q.r + s) * 0.93)) continue;
    put.push({ x, y, r: s });
  }
  // drift the same plant along the bed instead of confetti
  put.sort((a, b) => (it.w >= it.h ? a.x - b.x : a.y - b.y));
  for (const q of put) { if (run-- <= 0) { kind = (kind + 1 + Math.floor(r() * 2)) % 3; run = 2 + Math.floor(r() * 3); } shapes.push(...shrub(q.x, q.y, q.r, kind, r)); }
  return [...out, ...shapes, ...draftedEdge(it, 0.09, it.id)];
}

function tree(it: Item): Prim[] {
  const r = rng(it.id + 'tree'), a = it.w / 2, b = it.h / 2, n = Math.max(14, Math.round((a + b) * 1.9));
  const rim: Pt[] = [];
  for (let i = 0; i < n * 2; i++) { const t = (i / (n * 2)) * Math.PI * 2, q = i % 2 ? 0.93 + r() * 0.025 : 0.985 + r() * 0.03; rim.push({ x: Math.cos(t) * a * q, y: Math.sin(t) * b * q }); }
  const rays: Cmd[] = [], fine: Cmd[] = [];
  const m = Math.max(16, Math.round((a + b) * 2.6));
  for (let i = 0; i < m; i++) {
    const t = (i / m) * Math.PI * 2 + (r() - 0.5) * 0.12, q = 0.62 + r() * 0.3, s = i % 3 === 0 ? 0.1 : 0.32 + r() * 0.12;
    (i % 3 === 0 ? rays : fine).push(['M', Math.cos(t) * a * s, Math.sin(t) * b * s], ['L', Math.cos(t) * a * q, Math.sin(t) * b * q]);
    if (i % 3 === 0) for (const f of [0.45, 0.62]) { const u = t + 0.16, v = t - 0.16; rays.push(['M', Math.cos(t) * a * f, Math.sin(t) * b * f], ['L', Math.cos(u) * a * (f + 0.2), Math.sin(u) * b * (f + 0.2)], ['M', Math.cos(t) * a * f, Math.sin(t) * b * f], ['L', Math.cos(v) * a * (f + 0.2), Math.sin(v) * b * (f + 0.2)]); }
  }
  const o: Prim[] = [
    P(smooth(rim.map((p) => ({ x: p.x + 0.35, y: p.y + 0.45 }))), { fill: INK, op: 0.1 }),
    P(smooth(rim), { fill: it.existing ? WASH.canopy : WASH.canopyNew, op: 0.72 }),
    P(smooth(rim), { stroke: INK, w: it.existing ? 0.13 : 0.09 }),
    P(rays, { stroke: INK, w: 0.07, cap: 'round' }), P(fine, { stroke: INK2, w: 0.045, cap: 'round' }),
    P(ell(0, 0, 0.42), { fill: it.existing ? INK : '#fff', stroke: INK, w: 0.08 }),
  ];
  return o;
}

function chair(): Prim[] {
  return [P(box(-0.72, -0.7, 1.44, 1.35, 0.25), { fill: WASH.cloth, stroke: INK, w: 0.07 }), P([['M', -0.72, -0.42], ['C', -0.4, -0.62, 0.4, -0.62, 0.72, -0.42]], { stroke: INK, w: 0.07 })];
}
function dining(it: Item): Prim[] {
  const out: Prim[] = chairLayout(it).flatMap((c) => place(chair(), c.x, c.y, c.rot));
  out.push(P(it.shape === 'ellipse' ? ell(0.12, 0.16, it.w / 2, it.h / 2) : box(-it.w / 2 + 0.12, -it.h / 2 + 0.16, it.w, it.h, 0.2), { fill: INK, op: 0.14 }));
  out.push(P(it.shape === 'ellipse' ? edgeCmds(it) : box(-it.w / 2, -it.h / 2, it.w, it.h, 0.2), { fill: WASH.wood, stroke: INK, w: 0.09 }));
  const d: Cmd[] = [], n = Math.max(3, Math.round(it.h / 0.65));
  for (let i = 1; i < n; i++) d.push(...clipLine(-it.w / 2 + 0.1, -it.h / 2 + (it.h * i) / n, it.w / 2 - 0.1, -it.h / 2 + (it.h * i) / n, it));
  out.push(P(d, { stroke: INK2, w: 0.035 }));
  return out;
}
function seating(it: Item): Prim[] {
  const a = it.w / 2, b = it.h / 2, k = it.seat ?? 'chair';
  if (k === 'bench') {
    const d: Cmd[] = []; for (let i = 1; i < 4; i++) d.push(...line(-a, -b + (it.h * i) / 4, a, -b + (it.h * i) / 4));
    return [P(box(-a, -b, it.w, it.h, 0.1), { fill: WASH.wood, stroke: INK, w: 0.08 }), P(d, { stroke: INK2, w: 0.04 }), P(line(-a, -b + 0.12, a, -b + 0.12), { stroke: INK, w: 0.16 })];
  }
  const arm = Math.min(0.35, it.w * 0.14), back = Math.min(0.55, it.h * 0.24);
  const out: Prim[] = [
    P(box(-a, -b, it.w, it.h, 0.28), { fill: WASH.cloth, stroke: INK, w: 0.09 }),
    P([['M', -a + arm, b], ['L', -a + arm, -b + back], ['L', a - arm, -b + back], ['L', a - arm, b]], { stroke: INK, w: 0.06 }),
  ];
  if (k === 'sofa') { const n = Math.max(2, Math.round((it.w - 0.8) / 2.1)), d: Cmd[] = []; for (let i = 1; i < n; i++) { const x = -a + arm + ((it.w - 2 * arm) * i) / n; d.push(...line(x, -b + back, x, b)); } out.push(P(d, { stroke: INK, w: 0.05 })); }
  else { const d: Cmd[] = []; for (let i = 1; i < 5; i++) { const x = -a + arm + ((it.w - 2 * arm) * i) / 5; d.push(...line(x, -b + back, x, b - 0.1)); } out.push(P(d, { stroke: HAIR, w: 0.04 })); }
  return out;
}
function firepit(it: Item): Prim[] {
  const a = it.w / 2, b = it.h / 2, n = Math.max(10, Math.round((a + b) * Math.PI / 0.75)), d: Cmd[] = [], r = rng(it.id + 'f');
  for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; d.push(['M', Math.cos(t) * a * 0.7, Math.sin(t) * b * 0.7], ['L', Math.cos(t) * a, Math.sin(t) * b]); }
  const fl: Cmd[] = [];
  for (let i = 0; i < 3; i++) { const x = (i - 1) * a * 0.32, h = b * (i === 1 ? 0.5 : 0.34), q = a * 0.13 + r() * 0.03; fl.push(['M', x, b * 0.34], ['C', x - q * 2, b * 0.1, x - q * 0.2, -h * 0.4, x + q * 0.3, -h], ['C', x + q * 0.4, -h * 0.3, x + q * 2, b * 0.05, x, b * 0.34], ['Z']); }
  const outer = it.shape === 'ellipse' ? ell(0, 0, a, b) : box(-a, -b, it.w, it.h, 0.1);
  return [P(outer, { fill: '#c9d1cb', stroke: INK, w: 0.12 }), ...(it.shape === 'ellipse' ? [P(d, { stroke: INK, w: 0.06 })] : []),
    P(it.shape === 'ellipse' ? ell(0, 0, a * 0.7, b * 0.7) : box(-a * 0.8, -b * 0.7, it.w * 0.8, it.h * 0.7), { fill: WASH.fire, stroke: INK, w: 0.08 }), P(fl, { stroke: INK, w: 0.06, fill: '#fff6dc' })];
}
function pergola(it: Item): Prim[] {
  const a = it.w / 2, b = it.h / 2, d: Cmd[] = [], n = Math.max(4, Math.round(it.w / 1.33));
  for (let i = 0; i <= n; i++) { const x = -a + (it.w * i) / n; d.push(...line(x, -b - 0.5, x, b + 0.5)); }
  const posts: Cmd[] = [[-a, -b], [a, -b], [a, b], [-a, b]].flatMap(([x, y]) => box(x - 0.25, y - 0.25, 0.5, 0.5));
  return [P(box(-a, -b, it.w, it.h), { fill: '#ffffff', op: 0.25 }), P(d, { stroke: INK2, w: 0.06, dash: [0.7, 0.35] }), P([...line(-a - 0.6, -b, a + 0.6, -b), ...line(-a - 0.6, b, a + 0.6, b)], { stroke: INK, w: 0.12 }), P(posts, { fill: INK })];
}
function lawn(it: Item): Prim[] {
  return [P(edgeCmds(it), { fill: WASH.lawn }), P(turf(it, 1.1, 900), { stroke: '#7fa079', w: 0.05, cap: 'round' }), ...draftedEdge(it, 0.06, it.id)];
}
/** little three-blade tufts */
function turf(it: Item, per: number, max: number): Cmd[] {
  const r = rng(it.id + 'turf'), d: Cmd[] = [], n = Math.min(max, Math.round(it.w * it.h * per)), win = outline(it);
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * (it.w - 0.5), y = (r() - 0.5) * (it.h - 0.5), s = 0.14 + r() * 0.12;
    if (it.shape === 'ellipse' && !inPoly({ x: x * 1.05, y: y * 1.05 }, win)) continue;
    d.push(['M', x, y], ['L', x - s * 0.5, y - s], ['M', x, y], ['L', x + s * 0.45, y - s * 0.95]);
  }
  return d;
}

/** Symbol in item-local feet, centred on 0,0, unrotated. */
export function symbol(it: Item): Prim[] {
  switch (it.kind) {
    case 'patio': case 'path': {
      const m = it.material ?? 'pavers';
      return [P(edgeCmds(it), { fill: WASH[m] }), ...SURF[m](it), ...draftedEdge(it, it.kind === 'patio' ? 0.13 : 0.09, it.id)];
    }
    case 'lawn': return lawn(it);
    case 'bed': return bed(it);
    case 'tree': return tree(it);
    case 'dining': return dining(it);
    case 'seating': return seating(it);
    case 'firepit': return firepit(it);
    case 'pergola': return pergola(it);
  }
}

/** Drawn bottom to top in this order, then by position in the list. */
const Z: Record<Item['kind'], number> = { lawn: 0, bed: 1, path: 2, patio: 3, firepit: 4, dining: 5, seating: 5, pergola: 6, tree: 7 };
export const drawOrder = (items: Item[]) => items.map((it, i) => ({ it, i })).sort((a, b) => Z[a.it.kind] - Z[b.it.kind] || a.i - b.i).map((e) => e.it);

const cache = new WeakMap<Item, Prim[]>();
const shapeCache = new Map<string, Prim[]>();
/** Items are immutable, and moving one keeps its shape, so symbols are cached by shape rather than position. */
export function symbolCached(it: Item): Prim[] {
  const hit = cache.get(it);
  if (hit) return hit;
  const k = `${it.id}|${it.kind}|${it.shape}|${it.w}|${it.h}|${it.material}|${it.fire}|${it.seat}|${it.seats}|${it.existing}`;
  let s = shapeCache.get(k);
  if (!s) { if (shapeCache.size > 600) shapeCache.clear(); s = symbol(it); shapeCache.set(k, s); }
  cache.set(it, s);
  return s;
}
export { turf };
