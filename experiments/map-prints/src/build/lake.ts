import type { LL } from '../engine/geo';
import type { Feature } from '../data/bin';
import type { Lake } from '../data/lakes';
import { refId } from '../data/need';
import { bounds, inPolygon, ringArea, simplify, simplifyRing } from '../engine/graph';
import { combine, datasets, features, frameAt, healEdges, STREET_CLASS, type Frame, type Raw } from './place';
import { WORLD, zoomFor, type Bounds, type TileStore } from './tiles';

const LAKE = new Set(['lake', 'reservoir', 'water', 'pond', 'basin', 'lagoon', 'oxbow']);
const wanted = (p: Record<string, any>, t: number) => t === 3 && (LAKE.has(p.class) || LAKE.has(p.subtype)) && !['human_made', 'wastewater', 'ocean', 'physical'].includes(p.subtype);
/** distance from the origin to a set of rings; 0 when inside */
function away(rings: number[][]) { if (inPolygon(rings, 0, 0)) return 0; let d = Infinity; for (const r of rings) for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length, dx = r[j] - r[i], dy = r[j + 1] - r[i + 1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, -(r[i] * dx + r[i + 1] * dy) / L)) : 0; d = Math.min(d, Math.hypot(r[i] + dx * t, r[i + 1] + dy * t)); } return d; }

/** Follows one lake from tile to tile until its whole shore has been found. */
async function follow(store: TileStore, id: string, start: Bounds, z: number, F: Frame): Promise<Raw[]> {
  const s = WORLD / 2 ** z, k = 4096 * 2 ** (14 - z), done = new Set<string>(), out: Raw[] = []; let edge: [number, number][] = []; for (let x = Math.floor(start.x0 / s); x <= Math.floor(start.x1 / s); x++) for (let y = Math.floor(start.y0 / s); y <= Math.floor(start.y1 / s); y++) edge.push([x, y]);
  while (edge.length) {
    const now = edge.filter(([x, y]) => !done.has(`${x}/${y}`) && (done.add(`${x}/${y}`), true)); edge = []; if (done.size > 900) throw new Error('That lake is too large to draw whole.');
    const got = await Promise.all(now.map(async ([x, y]) => ({ x, y, raw: await features(store, 'base', 'water', z, { x0: x * s + 1, y0: y * s + 1, x1: (x + 1) * s - 1, y1: (y + 1) * s - 1 }, F, p => p.id === id) })));
    for (const { x, y, raw } of got) for (const r of raw) { out.push(r); const X0 = x * k - F.ox, Y1 = F.oy - y * k; for (const l of r.lines) { const b = bounds(l); if (b[0] < X0) edge.push([x - 1, y]); if (b[2] > X0 + k) edge.push([x + 1, y]); if (b[3] > Y1) edge.push([x, y - 1]); if (b[1] < Y1 - k) edge.push([x, y + 1]); } }
  }
  return out;
}

export async function buildLake(store: TileStore, q: LL & { radius: number }): Promise<Lake> {
  const F0 = frameAt(q), look = F0.box(q.radius, q.radius), first = await features(store, 'base', 'water', 12, look, F0, wanted); if (!first.length) throw new Error('There is no lake within reach of that point. Pick a point on the shore.');
  // nearest water wins, but a big lake beside a tiny pond is almost always the one people mean
  const by = new Map<string, { d: number; a: number; p: Raw['p'] }>(); for (const r of first) { const d = away(r.lines) * F0.u, a = Math.abs(r.lines.reduce((t, l) => t + ringArea(l), 0)) * F0.u ** 2, o = by.get(r.id); if (o) { o.d = Math.min(o.d, d); o.a += a; } else by.set(r.id, { d, a, p: r.p }); }
  const [id, hit] = [...by].sort((a, b) => a[1].d - 0.4 * Math.sqrt(a[1].a) - (b[1].d - 0.4 * Math.sqrt(b[1].a)))[0]; if (hit.d > q.radius) throw new Error('There is no lake within reach of that point. Pick a point on the shore.');
  const rough = await follow(store, id, look, 10, F0), src = (rough.length ? rough : first.filter(r => r.id === id)), bb = src.reduce((b, r) => r.lines.reduce((c, l) => { const e = bounds(l); return [Math.min(c[0], e[0]), Math.min(c[1], e[1]), Math.max(c[2], e[2]), Math.max(c[3], e[3])]; }, b), [Infinity, Infinity, -Infinity, -Infinity]);
  const world: Bounds = { x0: F0.ox + bb[0], x1: F0.ox + bb[2], y0: F0.oy - bb[3], y1: F0.oy - bb[1] }, mid = { lon: ((world.x0 + world.x1) / 2 / WORLD) * 360 - 180, lat: (Math.atan(Math.sinh(Math.PI * (1 - (world.y0 + world.y1) / WORLD))) * 180) / Math.PI }, F = frameAt(mid);
  const z = Math.max(9, zoomFor(world, 13, 13)), raw = await follow(store, id, { x0: (world.x0 + world.x1) / 2, x1: (world.x0 + world.x1) / 2, y0: (world.y0 + world.y1) / 2, y1: (world.y0 + world.y1) / 2 }, z, F).then(async r => (r.length ? r : follow(store, id, world, z, F)));
  const path = (r: number[]) => { const o = []; for (let i = 0; i < r.length; i += 2) o.push({ x: r[i], y: r[i + 1] }); return o; }, polys = combine('union', raw.flatMap(r => r.lines.map(path))).sort((a, b) => Math.abs(ringArea(b[0])) - Math.abs(ringArea(a[0]))), tol = 0.8 * 2 ** (13 - z) * 2, minI = 120 / F.u ** 2;
  const main = polys[0].filter((r, i) => !i || Math.abs(ringArea(r)) > minI), shape = main.map(r => F.toMetres(simplifyRing(r, tol))), b = bounds(shape[0]), len = (r: ArrayLike<number>) => { let s = 0; for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; s += Math.hypot(r[j] - r[i], r[j + 1] - r[i + 1]); } return s; };
  // ---- a little of what lies around it: other water, and the roads people arrive by
  const hx = Math.max(-b[0], b[2]), hy = Math.max(-b[1], b[3]), reach = Math.max(hx, hy) * 1.6, box = F.box(reach, reach), zo = Math.max(8, zoomFor(box, 7, 13)), zs = Math.max(8, zoomFor(box, 7, 14)), used = new Set<string>(); datasets(raw, used);
  const [wat, seg] = await Promise.all([features(store, 'base', 'water', zo, box, F, (p, t) => p.id !== id && ((t === 3 && !['human_made', 'spring', 'physical', 'wastewater'].includes(p.subtype)) || (t === 2 && p.class === 'river'))), features(store, 'transportation', 'segment', zs, box, F, (p, t) => t === 2 && p.subtype === 'road' && p.class in STREET_CLASS && STREET_CLASS[p.class] < 5)]); datasets(wat, used); datasets(seg, used); healEdges(seg, zs, F);
  const tO = Math.max(2, (reach / F.u) / 4000), others = combine('union', wat.filter(r => r.type === 3).flatMap(r => r.lines.map(path))).filter(p => Math.abs(ringArea(p[0])) * F.u ** 2 > (reach / 250) ** 2).map(p => p.map(r => F.toMetres(simplifyRing(r, tO)))).filter(p => p[0].length > 5);
  const roads: Feature[][] = [[], [], [], [], [], []]; for (const r of seg) for (const l of r.lines) { const s = simplify(l, tO); if (s.length > 3) roads[STREET_CLASS[r.p.class]].push([F.toMetres(s)]); }
  return { id: refId('lake', q), name: String(hit.p['@name'] ?? ''), lat: mid.lat, lon: mid.lon, hx, hy, reach, shape, area: shape.reduce((a, r) => a + ringArea(r), 0), shore: shape.reduce((a, r) => a + len(r), 0), islands: shape.length - 1, others, roads, sources: [...used].sort(), release: await store.release() };
}
