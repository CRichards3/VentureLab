/** Turns raw map tiles into the same Place the baked cities use: streets by class, water, parks and city blocks, in metres around a centre. */
import { ClipType, FillRule, booleanOpWithPolyTree, PolyTree64, type Path64, type Paths64, type PolyPath64 } from 'clipper2-ts';
import type { Feature } from '../data/bin';
import type { LL } from '../engine/geo';
import { localFrame } from '../engine/geo';
import { bounds, chains, faces, inPolygon, nodeSegments, pushLine, ringArea, simplify, simplifyRing, type Seg } from '../engine/graph';
import type { Place } from '../data/places';
import type { Buildings } from '../data/buildings';
import { refId } from '../data/need';
import { latToY, lonToX, tilesIn, WORLD, xToLon, yToLat, zoomFor, type Bounds, type TileStore } from './tiles';

export const STREET_CLASS: Record<string, number> = { motorway: 0, trunk: 0, primary: 1, secondary: 2, tertiary: 3, residential: 4, unclassified: 4, living_street: 4, pedestrian: 5 };
const PARK = new Set(['park', 'cemetery', 'golf_course', 'nature_reserve', 'recreation_ground', 'zoo', 'village_green', 'national_park', 'protected_landscape_seascape', 'state_park']);
const RAIL = new Set(['standard_gauge', 'narrow_gauge', 'light_rail', 'monorail', 'funicular']);
/** city blocks are only traced when the area is small enough for them to be visible */
export const MAX_BLOCK_RADIUS = 12000;

/** A frame of whole numbers around the centre: x east, y north, one unit = 1/4096 of a z14 tile. */
export function frameAt(c: LL) {
  const ox = Math.round(lonToX(c.lon)), oy = Math.round(latToY(c.lat)), F = localFrame(c), u = (2 * Math.PI * 6378137 * Math.cos((c.lat * Math.PI) / 180)) / WORLD;
  return {
    ox, oy, /** metres per unit at the centre */ u,
    toMetres(p: ArrayLike<number>) { const o = new Float64Array(p.length); for (let i = 0; i < p.length; i += 2) { const [x, y] = F.fwd({ lon: xToLon(ox + p[i]), lat: yToLat(oy - p[i + 1]) }); o[i] = x; o[i + 1] = y; } return o; },
    box(hx: number, hy: number): Bounds { const a = F.inv(-hx, hy), b = F.inv(hx, -hy); return { x0: lonToX(a.lon), y0: latToY(a.lat), x1: lonToX(b.lon), y1: latToY(b.lat) }; },
  };
}
export type Frame = ReturnType<typeof frameAt>;

export interface Raw { id: string; type: number; p: Record<string, any>; /** flat local units, y up */ lines: number[][] }
/** All features of one layer in a box. `cut` trims line work to its own tile so nothing is drawn twice; polygons keep the overlap and are merged later. */
export async function features(store: TileStore, theme: 'transportation' | 'base' | 'buildings', layer: string, z: number, b: Bounds, F: Frame, want: (p: Record<string, any>, type: number) => boolean): Promise<Raw[]> {
  const list = tilesIn(b, z), mul = 2 ** (14 - z), out: Raw[] = [];
  const tiles = await Promise.all(list.map(async t => ({ t, v: await store.vector(theme, z, t.x, t.y) })));
  for (const { t, v } of tiles) {
    const l = v?.layers[layer]; if (!l) continue; const e = l.extent, k = (4096 / e) * mul, bx = t.ux * 4096 * mul - F.ox, by = F.oy - t.y * 4096 * mul;
    for (let i = 0; i < l.length; i++) {
      const f = l.feature(i); if (!want(f.properties, f.type)) continue; let g = f.loadGeometry().map(r => r.flatMap(q => [q.x, q.y])); if (f.type === 2) g = g.flatMap(r => cutLine(r, e)); if (!g.length) continue;
      out.push({ id: String(f.properties.id ?? `${t.x}/${t.y}/${i}`), type: f.type, p: f.properties, lines: g.map(r => { const o = new Array<number>(r.length); for (let j = 0; j < r.length; j += 2) { o[j] = Math.round(bx + r[j] * k); o[j + 1] = Math.round(by - r[j + 1] * k); } return o; }) });
    }
  }
  return out;
}
/** Clip a polyline to 0…e in both axes. */
export function cutLine(p: number[], e: number): number[][] {
  const out: number[][] = []; let cur: number[] | null = null;
  for (let i = 2; i < p.length; i += 2) {
    const x0 = p[i - 2], y0 = p[i - 1], dx = p[i] - x0, dy = p[i + 1] - y0; let a = 0, b = 1, ok = true;
    for (const [q, r] of [[-dx, x0], [dx, e - x0], [-dy, y0], [dy, e - y0]]) { if (!q) { if (r < 0) ok = false; } else { const t = r / q; if (q < 0) a = Math.max(a, t); else b = Math.min(b, t); } }
    if (!ok || a > b) { cur = null; continue; } if (!cur || a > 0) { cur = [x0 + dx * a, y0 + dy * a]; out.push(cur); } cur.push(x0 + dx * b, y0 + dy * b); if (b < 1) cur = null;
  }
  return out.filter(l => l.length > 3 && (l.length > 4 || l[0] !== l[2] || l[1] !== l[3]));
}
/** The two halves of a road that crosses a tile edge were rounded separately; make them meet on the same point. */
export function healEdges(raw: Raw[], z: number, F: Frame) {
  const s = 4096 * 2 ** (14 - z), tol = 3 * 2 ** (14 - z), seen = new Map<string, number[][]>(), mod = (v: number) => ((v % s) + s) % s === 0;
  for (const r of raw) for (const l of r.lines) for (const i of [0, l.length - 2]) {
    const vx = mod(l[i] + F.ox), hy = mod(F.oy - l[i + 1]); if (!vx && !hy) continue; const k = `${r.id}|${vx ? 'x' + l[i] : 'y' + l[i + 1]}`, at = seen.get(k), m = at?.find(q => Math.abs(q[0] - l[i]) <= tol && Math.abs(q[1] - l[i + 1]) <= tol); if (m) { l[i] = m[0]; l[i + 1] = m[1]; } else if (at) at.push([l[i], l[i + 1]]); else seen.set(k, [[l[i], l[i + 1]]]);
  }
  return raw;
}

const toPath = (r: number[]): Path64 => { const o: Path64 = []; for (let i = 0; i < r.length; i += 2) o.push({ x: r[i], y: r[i + 1] }); return o; };
const fromPath = (p: Path64) => p.flatMap(q => [q.x, q.y]);
const boxPath = (F: Frame, b: Bounds): Path64 => { const x0 = Math.round(b.x0 - F.ox), x1 = Math.round(b.x1 - F.ox), y0 = Math.round(F.oy - b.y1), y1 = Math.round(F.oy - b.y0); return [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }]; };
/** One polygon operation, returned as outer rings with their own holes. */
export function combine(op: 'union' | 'cut' | 'within', a: Paths64, b: Paths64 = []): number[][][] {
  const t = new PolyTree64(); booleanOpWithPolyTree(op === 'union' ? ClipType.Union : op === 'cut' ? ClipType.Difference : ClipType.Intersection, a, b, t, FillRule.NonZero); const out: number[][][] = [];
  const walk = (n: PolyPath64) => { for (let i = 0; i < n.count; i++) { const o = n.child(i), rings = [fromPath(o.poly!)]; for (let j = 0; j < o.count; j++) { const h = o.child(j); rings.push(fromPath(h.poly!)); walk(h); } out.push(rings); } };
  walk(t); return out;
}
const tidy = (polys: number[][][], tol: number, minArea: number) => polys.map(r => r.filter((q, i) => Math.abs(ringArea(q)) >= (i ? minArea * 0.5 : minArea)).map(q => simplifyRing(q, tol)).filter(q => q.length >= 6)).filter((r, i) => r.length && Math.abs(ringArea(polys[i][0])) >= minArea);
export const datasets = (raw: Raw[], into: Set<string>) => { for (const r of raw) for (const m of String(r.p.sources ?? '').matchAll(/"dataset":"([^"]+)"/g)) into.add(m[1]); };

/** mean direction a block is built on, 0…89°, weighted by edge length */
export function bearingOf(r: ArrayLike<number>) { let s = 0, c = 0; for (let i = 0, n = r.length; i < n; i += 2) { const j = (i + 2) % n, dx = r[j] - r[i], dy = r[j + 1] - r[i + 1], L = Math.hypot(dx, dy); if (!L) continue; const a = Math.atan2(dy, dx) * 4; s += Math.sin(a) * L; c += Math.cos(a) * L; } return (Math.round((Math.atan2(s, c) / 4) * (180 / Math.PI)) + 360) % 90; }

export interface PlaceRequest extends LL { /** half the side of the square, metres */ radius: number; name?: string; region?: string }

export async function buildPlace(store: TileStore, q: PlaceRequest): Promise<Place> {
  const F = frameAt(q), R = q.radius, core = F.box(R, R), src = new Set<string>(), m2 = 1 / (F.u * F.u); // m² → unit²
  const zs = zoomFor(core, R > 14000 ? 7 : 14, await store.maxZoom('transportation')), zb = Math.min(zoomFor(core, 8, 13), await store.maxZoom('base')), mul = 2 ** (14 - zs), mulB = 2 ** (14 - zb);
  const ring = Math.max(12000, R), ringBox = F.box(ring, ring), zr = zoomFor(ringBox, 3, 11), wantRing = ring > R * 1.15;
  const isWater = (p: Record<string, any>, t: number) => t === 3 && !['human_made', 'spring', 'physical', 'wastewater'].includes(p.subtype) && !['basin', 'wastewater', 'cape'].includes(p.class);
  const isPark = (p: Record<string, any>, t: number) => t === 3 && PARK.has(p.class);
  const tunnel = (p: Record<string, any>) => /"is_tunnel"/.test(String(p.road_flags ?? '')) && !/"between":\[/.test(String(p.road_flags ?? ''));
  const [seg, wat, land, far, farWat] = await Promise.all([
    features(store, 'transportation', 'segment', zs, core, F, (p, t) => t === 2 && ((p.subtype === 'road' && p.class in STREET_CLASS) || (p.subtype === 'rail' && RAIL.has(p.class)))),
    features(store, 'base', 'water', zb, core, F, (p, t) => isWater(p, t) || (t === 2 && ['river', 'canal', 'stream'].includes(p.class))),
    features(store, 'base', 'land_use', zb, core, F, isPark),
    wantRing ? features(store, 'transportation', 'segment', zr, ringBox, F, (p, t) => t === 2 && p.subtype === 'road' && (STREET_CLASS[p.class] ?? 9) < 4) : [],
    wantRing ? features(store, 'base', 'water', zr, ringBox, F, isWater) : [],
  ]);
  healEdges(seg, zs, F); healEdges(wat.filter(w => w.type === 2), zb, F); datasets(seg, src); datasets(wat, src); datasets(land, src);
  const cb = boxPath(F, core), cx0 = cb[0].x, cy0 = cb[0].y, cx1 = cb[2].x, cy1 = cb[2].y;
  const clip = (l: number[]) => clipBox(l, cx0, cy0, cx1, cy1);
  const long = (l: number[]) => { let s = 0; for (let i = 2; i < l.length; i += 2) s += Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]); return s * F.u; };
  // ---- streets: split at every junction, then joined back into the longest runs
  const segs: Seg[] = [], rail: number[][] = [];
  for (const r of seg) { if (r.p.subtype === 'rail') { if (!tunnel(r.p) && !/"is_tunnel"/.test(String(r.p.rail_flags ?? ''))) for (const l of r.lines) rail.push(...clip(l)); continue; } const lines = r.lines.flatMap(clip); if (tunnel(r.p) && lines.reduce((a, l) => a + long(l), 0) > 160) continue; for (const l of lines) pushLine(segs, l, STREET_CLASS[r.p.class]); }
  const noded = nodeSegments(segs, 2.2 * mul), tolS = Math.max(0.9 * mul, (R / 9000) * 0.9), runs = chains(noded).map(c => ({ c: c.c, pts: simplify(c.pts, tolS) }));
  const streets: Feature[][] = [[], [], [], [], [], []]; for (const c of runs) if (c.pts.length >= 4) streets[c.c].push([F.toMetres(c.pts)]);
  // ---- water and parks
  const W = (raw: Raw[]) => raw.filter(r => r.type === 3).flatMap(r => r.lines.map(toPath));
  const tolW = Math.max(1.1 * mulB, (R / 9000) * 0.9), waterU = tidy(combine('within', W(wat), [cb]), tolW, (R > 14000 ? (R / 120) ** 2 * 0.2 : 90) * m2);
  const waterPaths = waterU.flat().map(toPath), parksU = tidy(combine('cut', combine('within', W(land), [cb]).flat().map(toPath), waterPaths), Math.max(1.3 * mulB, tolW), (R > 14000 ? (R / 100) ** 2 : 1600) * m2);
  const creeks = wat.filter(r => r.type === 2).flatMap(r => r.lines.flatMap(clip)).filter(l => long(l) > R / 200);
  // ---- blocks: the ground between streets, shore and park edges
  const blocks: Feature[] = [], bearing: number[] = [];
  if (R <= MAX_BLOCK_RADIUS) {
    const g: Seg[] = []; for (const c of runs) pushLine(g, c.pts, 1); for (const p of [...waterU, ...parksU]) for (const r of p) pushLine(g, r, 2, true); pushLine(g, fromPath(cb), 3, true);
    const wet = index([...waterU, ...parksU]);
    for (const f of faces(nodeSegments(g, 1.2))) {
      const m = f.area / m2; let per = 0; const r0 = f.rings[0]; for (let i = 0; i < r0.length; i += 2) { const j = (i + 2) % r0.length; per += Math.hypot(r0[j] - r0[i], r0[j + 1] - r0[i + 1]); } if (m < 180 || (4 * f.area) / per < 12 / F.u) continue;
      if (wet(f.rings)) continue; blocks.push(f.rings.map(r => F.toMetres(r))); bearing.push(bearingOf(r0));
    }
  }
  // ---- the wider surroundings, main roads only
  const ringLines: Feature[][] = [[], [], [], []], hole = F.box(R * 0.985, R * 0.985), hb = boxPath(F, hole); let waterRing: Feature[] = [];
  if (wantRing) {
    healEdges(far, zr, F); for (const r of far) for (const l of r.lines) for (const c of outsideBox(l, hb[0].x, hb[0].y, hb[2].x, hb[2].y)) { const s = simplify(c, 14); if (long(s) > 60) ringLines[STREET_CLASS[r.p.class]].push([F.toMetres(s)]); }
    waterRing = tidy(combine('within', W(farWat), [boxPath(F, ringBox)]), 24, 20000 * m2).map(p => p.map(r => F.toMetres(r)));
  }
  return {
    id: refId('place', q), name: q.name ?? '', region: q.region ?? '', lat: q.lat, lon: q.lon, hx: R, hy: R, ring, spot: { lat: q.lat, lon: q.lon }, spotName: q.name ?? '', tolerance: Math.max(0.6, tolS * F.u), release: await store.release(), sources: [...src].sort(),
    streets, ring_: ringLines, water: waterU.map(p => p.map(r => F.toMetres(r))), waterRing: wantRing ? waterRing : waterU.map(p => p.map(r => F.toMetres(r))), parks: parksU.map(p => p.map(r => F.toMetres(r))), blocks, bearing,
    rail: rail.map(l => [F.toMetres(simplify(l, tolS))]), creeks: creeks.map(l => [F.toMetres(simplify(l, tolS))]),
  };
}
function clipBox(p: number[], x0: number, y0: number, x1: number, y1: number): number[][] {
  const out: number[][] = []; let cur: number[] | null = null;
  for (let i = 2; i < p.length; i += 2) {
    const ax = p[i - 2], ay = p[i - 1], dx = p[i] - ax, dy = p[i + 1] - ay; let a = 0, b = 1, ok = true;
    for (const [q, r] of [[-dx, ax - x0], [dx, x1 - ax], [-dy, ay - y0], [dy, y1 - ay]]) { if (!q) { if (r < 0) ok = false; } else { const t = r / q; if (q < 0) a = Math.max(a, t); else b = Math.min(b, t); } }
    if (!ok || a > b) { cur = null; continue; } if (!cur || a > 0) { cur = [Math.round(ax + dx * a), Math.round(ay + dy * a)]; out.push(cur); } cur.push(Math.round(ax + dx * b), Math.round(ay + dy * b)); if (b < 1) cur = null;
  }
  return out.filter(l => l.length > 4 || (l.length === 4 && (l[0] !== l[2] || l[1] !== l[3])));
}
/** the parts of a line that fall outside a box */
function outsideBox(p: number[], x0: number, y0: number, x1: number, y1: number): number[][] {
  const out: number[][] = []; let cur: number[] | null = null; const add = (a: number, b: number, c: number, d: number) => { if (cur && cur[cur.length - 2] === a && cur[cur.length - 1] === b) cur.push(c, d); else out.push((cur = [a, b, c, d])); };
  for (let i = 2; i < p.length; i += 2) {
    const ax = p[i - 2], ay = p[i - 1], dx = p[i] - ax, dy = p[i + 1] - ay; let a = 0, b = 1, hit = true; for (const [q, r] of [[-dx, ax - x0], [dx, x1 - ax], [-dy, ay - y0], [dy, y1 - ay]]) { if (!q) { if (r < 0) hit = false; } else { const t = r / q; if (q < 0) a = Math.max(a, t); else b = Math.min(b, t); } }
    if (!hit || a >= b) { add(ax, ay, p[i], p[i + 1]); continue; } if (a > 0) add(ax, ay, ax + dx * a, ay + dy * a); if (b < 1) { cur = null; add(ax + dx * b, ay + dy * b, p[i], p[i + 1]); }
  }
  return out;
}
/** Is a traced piece of ground really water or park? Votes with points just inside its longest edges, so a rounded shoreline cannot fool it. */
function index(polys: number[][][]) {
  const cell = 400, g = new Map<number, number[]>(), bb = polys.map(p => bounds(p[0]));
  bb.forEach((b, i) => { for (let x = Math.floor(b[0] / cell); x <= Math.floor(b[2] / cell); x++) for (let y = Math.floor(b[1] / cell); y <= Math.floor(b[3] / cell); y++) { const k = (x + 1e5) * 1e6 + y + 1e5, a = g.get(k); if (a) a.push(i); else g.set(k, [i]); } });
  const wet = (x: number, y: number) => (g.get((Math.floor(x / cell) + 1e5) * 1e6 + Math.floor(y / cell) + 1e5) ?? []).some(i => x > bb[i][0] && x < bb[i][2] && y > bb[i][1] && y < bb[i][3] && inPolygon(polys[i], x, y));
  return (rings: number[][]) => {
    const r = rings[0], e: [number, number][] = []; for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; e.push([(r[j] - r[i]) ** 2 + (r[j + 1] - r[i + 1]) ** 2, i]); } e.sort((a, b) => b[0] - a[0]); let yes = 0, n = 0;
    for (const [L2, i] of e.slice(0, 9)) { const j = (i + 2) % r.length, L = Math.sqrt(L2), nx = -(r[j + 1] - r[i + 1]) / L, ny = (r[j] - r[i]) / L; for (const d of [6, 2.5]) { const x = (r[i] + r[j]) / 2 + nx * d, y = (r[i + 1] + r[j + 1]) / 2 + ny * d; if (!inPolygon(rings, x, y)) continue; n++; if (wet(x, y)) yes++; break; } }
    return n > 0 && yes * 2 > n;
  };
}

/** Building outlines from z14 tiles. A building cut by a tile edge arrives in pieces with the same id and is put back together. */
export async function buildBuildings(store: TileStore, q: PlaceRequest): Promise<Buildings> {
  const F = frameAt(q), b = F.box(q.radius, q.radius), raw = await features(store, 'buildings', 'building', 14, b, F, (p, t) => t === 3 && !p.is_underground), src = new Set<string>(), by = new Map<string, Raw[]>(); datasets(raw, src);
  for (const r of raw) { const a = by.get(r.id); if (a) a.push(r); else by.set(r.id, [r]); }
  const shapes: Feature[] = [], heights: number[] = [], cb = boxPath(F, b), min = 9 / (F.u * F.u);
  for (const g of by.values()) {
    const h = Number(g[0].p.height) || (Number(g[0].p.num_floors) || 0) * 3.2; const polys = g.length > 1 ? combine('union', g.flatMap(r => r.lines.map(toPath))) : splitRings(g[0].lines);
    for (const p of polys) { const o = p[0], [x0, y0, x1, y1] = bounds(o); if (x1 < cb[0].x || x0 > cb[2].x || y1 < cb[0].y || y0 > cb[2].y || Math.abs(ringArea(o)) < min) continue; const s = [o, ...p.slice(1).filter(r => Math.abs(ringArea(r)) > min * 2)].map(r => simplifyRing(r, 0.75)).filter(r => r.length >= 6); if (!s.length) continue; shapes.push(s.map(r => F.toMetres(r))); heights.push(Math.min(655, Math.round(h * 10) / 10)); }
  }
  return { id: refId('buildings', q), lat: q.lat, lon: q.lon, radius: q.radius, shapes, heights, sources: [...src].sort(), release: await store.release() };
}
/** one tile feature may hold several polygons; an outer ring keeps the sign of the first */
function splitRings(rings: number[][]) { const out: number[][][] = []; let sign = 0; for (const r of rings) { const a = ringArea(r); if (!a) continue; if (!sign) sign = Math.sign(a); if (Math.sign(a) === sign) out.push([r]); else out[out.length - 1]?.push(r); } return out; }
