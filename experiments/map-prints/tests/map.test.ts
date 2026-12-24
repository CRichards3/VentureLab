import { describe, expect, it } from 'vitest';
import { buildPlace, cutLine, frameAt, STREET_CLASS } from '../src/build/place';
import { buildLake } from '../src/build/lake';
import { fill, sourceFromEnv } from '../src/build/source';
import { latToY, lonToX, tilesIn, WORLD, xToLon, yToLat, zoomFor, type TileStore } from '../src/build/tiles';
import { decodeLake, decodePlace, encodeLake, encodePlace } from '../src/data/codec';
import { addData } from '../src/data/add';
import { parseRef, refId } from '../src/data/need';
import { terrainCredit } from '../src/engine/credits';
import { chains, faces, inPolygon, nodeSegments, pushLine, ringArea, type Seg } from '../src/engine/graph';
import { shoreField } from '../src/engine/field';
import { Path } from '../src/engine/scene';
import { localFrame } from '../src/engine/geo';

const C = { lat: 41.2, lon: -73.7 }, F = frameAt(C);
interface Thing { theme: string; layer: string; type: 2 | 3; p: Record<string, any>; /** metres around C, y up; axis-aligned boxes or lines */ pts: [number, number][] }
/** A made-up world cut into tiles the way real vector tiles are: each piece clipped to its tile plus a small overlap. */
function world(things: Thing[]): TileStore & { asked: string[] } {
  const asked: string[] = [], W = localFrame(C); const place = (q: [number, number]) => { const g = W.inv(q[0], q[1]); return [lonToX(g.lon), latToY(g.lat)]; };
  return { asked, release: async () => 'test', maxZoom: async () => 14, dem: async () => null, vector: async (theme, z, x, y) => {
    asked.push(`${theme}/${z}/${x}/${y}`); const s = WORLD / 2 ** z, lo = -64, hi = 4096 + 64, layers: Record<string, any> = {};
    things.filter(t => t.theme === theme).forEach((t, i) => {
      const p = t.pts.map(place).map(([a, b]) => [((a - x * s) / s) * 4096, ((b - y * s) / s) * 4096]); let out: number[][] = [];
      if (t.type === 2) { const [a, b] = p; let t0 = 0, t1 = 1; for (const k of [0, 1]) { const d = b[k] - a[k]; if (Math.abs(d) < 1e-9) { if (a[k] < lo || a[k] > hi) return; } else { const u = (lo - a[k]) / d, v = (hi - a[k]) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } } if (t0 >= t1) return; out = [t0, t1].map(u => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); }
      else { const xs = p.map(q => Math.max(lo, Math.min(hi, q[0]))), ys = p.map(q => Math.max(lo, Math.min(hi, q[1]))), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]; if (x1 - x0 < 1 || y1 - y0 < 1) return; out = [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]; }
      const l = (layers[t.layer] ??= { extent: 4096, fs: [] as any[], get length() { return this.fs.length; }, feature(n: number) { return this.fs[n]; } }); l.fs.push({ type: t.type, properties: { id: `t${i}`, ...t.p }, loadGeometry: () => [out.map(([a, b]) => ({ x: Math.round(a), y: Math.round(b) }))] });
    }); return Object.keys(layers).length ? ({ layers } as any) : null;
  } };
}
const box = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const grid = (n: number, step: number): Thing[] => Array.from({ length: n }, (_, i) => { const o = (i - (n - 1) / 2) * step, h = ((n - 1) / 2) * step; return [[[-h, o], [h, o]], [[o, -h], [o, h]]].map(pts => ({ theme: 'transportation', layer: 'segment', type: 2 as const, p: { subtype: 'road', class: 'residential', '@name': 'x' }, pts: pts as [number, number][] })); }).flat();
const len = (r: ArrayLike<number>) => { let s = 0; for (let i = 2; i < r.length; i += 2) s += Math.hypot(r[i] - r[i - 2], r[i + 1] - r[i - 1]); return s; };

describe('tiles', () => {
  it('projection goes there and back', () => { for (const [lat, lon] of [[0, 0], [41.2, -73.7], [-45, 168.5], [70, 25]]) { expect(xToLon(lonToX(lon))).toBeCloseTo(lon, 8); expect(yToLat(latToY(lat))).toBeCloseTo(lat, 8); } expect(lonToX(-180)).toBe(0); expect(latToY(0)).toBeCloseTo(WORLD / 2, 3); });
  it('covers a box, wraps at the date line, and stays inside the poles', () => { const s = WORLD / 16; expect(tilesIn({ x0: s * 2 + 1, y0: s * 3 + 1, x1: s * 4 - 1, y1: s * 4 - 1 }, 4)).toHaveLength(2); expect(tilesIn({ x0: -10, y0: s, x1: 10, y1: s + 1 }, 4).map(t => t.x)).toEqual([15, 0]); expect(tilesIn({ x0: 0, y0: -5 * s, x1: 1, y1: 1 }, 4)).toHaveLength(1); });
  it('never asks for more tiles than it is told', () => { for (const w of [100, 5e5, 2e7]) { const z = zoomFor({ x0: 0, y0: 0, x1: w, y1: w / 2 }, 13, 14); expect(z === 14 || w / (WORLD / 2 ** z) > 6).toBe(true); expect(w / (WORLD / 2 ** z)).toBeLessThanOrEqual(13); } });
  it('lines are cut at the tile edge, so overlaps are not drawn twice', () => { const c = cutLine([-50, 100, 5000, 100], 4096); expect(c).toHaveLength(1); expect(Math.min(c[0][0], c[0][c[0].length - 2])).toBe(0); expect(Math.max(c[0][0], c[0][c[0].length - 2])).toBe(4096); expect(cutLine([-50, 5, -10, 5], 4096)).toEqual([]); });
  it('the source can be swapped without touching code', () => { expect(sourceFromEnv({}).release).toBeUndefined(); const s = sourceFromEnv({ HACHURE_TILES: 'file:///maps/{theme}.pmtiles', HACHURE_DEM: 'https://x/{z}/{x}/{y}.png' }); expect(fill(s.tiles, { theme: 'base', release: 'r' })).toBe('file:///maps/base.pmtiles'); expect(s.list).toBeUndefined(); expect(fill(s.dem, { z: 1, x: 2, y: 3 })).toBe('https://x/1/2/3.png'); });
});
describe('stitching a place from tiles', () => {
  const step = 200, n = 9, things: Thing[] = [...grid(n, step), { theme: 'base', layer: 'water', type: 3, p: { subtype: 'lake', class: 'lake' }, pts: box(1000, -900, 1900, 900) }]; const store = world(things);
  it('joins streets across tile edges with nothing lost or doubled', async () => {
    const p = await buildPlace(store, { ...C, radius: 2000 }); expect(new Set(store.asked.filter(a => a.startsWith('transportation'))).size).toBeGreaterThan(1); const all = p.streets.flat().map(s => len(s[0])).reduce((a, b) => a + b, 0), want = 2 * n * (n - 1) * step; expect(all / want).toBeGreaterThan(0.995); expect(all / want).toBeLessThan(1.005); expect(p.streets[STREET_CLASS.residential].length).toBeGreaterThan(0);
  });
  it('traces every block once, at the right size, and merges water over the seams', async () => {
    const p = await buildPlace(store, { ...C, radius: 2000 }), whole = p.blocks.filter(b => Math.max(...[...b[0]].map(Math.abs)) < 805); expect(whole.length).toBe((n - 1) ** 2); for (const b of whole) { const a = Math.abs(ringArea(b[0])); expect(a).toBeGreaterThan(200 * 200 * 0.6); expect(a).toBeLessThan(200 * 200 * 1.01); } expect(p.water).toHaveLength(1); expect(Math.abs(ringArea(p.water[0][0])) / (900 * 1800)).toBeCloseTo(1, 1);
  });
  it('survives being packed and unpacked', async () => { const p = await buildPlace(store, { ...C, radius: 2000 }), b = encodePlace(p), q = decodePlace(b); expect(q.id).toBe(p.id); expect(q.blocks).toHaveLength(p.blocks.length); const s = (x: typeof p) => x.streets.flat().map(f => len(f[0])).reduce((a, c) => a + c, 0); expect(s(q) / s(p)).toBeCloseTo(1, 2); expect(addData(b)).toMatchObject({ kind: 'place', id: p.id }); expect(() => addData(new Uint8Array(40))).toThrow(/not Hachure/); });
});
describe('a lake', () => {
  it('is followed over as many tiles as it takes, with its area right', async () => {
    const store = world([{ theme: 'base', layer: 'water', type: 3, p: { id: 'big', subtype: 'lake', class: 'lake', '@name': 'Long Water' }, pts: box(-1500, -9000, 1500, 400) }, { theme: 'base', layer: 'water', type: 3, p: { id: 'pond', subtype: 'pond', class: 'pond', '@name': 'Pond' }, pts: box(1700, 0, 1800, 100) }]); const l = await buildLake(store, { lat: C.lat, lon: C.lon, radius: 2000 });
    expect(l.name).toBe('Long Water'); expect(l.area / (3000 * 9400)).toBeCloseTo(1, 1); expect(l.hy).toBeGreaterThan(4500); expect(l.islands).toBe(0); const q = decodeLake(encodeLake(l)); expect(q.area / l.area).toBeCloseTo(1, 2); expect(q.name).toBe('Long Water');
  });
  it('says so when there is none', async () => { await expect(buildLake(world([]), { ...C, radius: 2000 })).rejects.toThrow(/no lake/i); });
});
describe('street graph', () => {
  const sq = (o: number, s: number): Seg[] => { const out: Seg[] = []; pushLine(out, [o, o, o + s, o, o + s, o + s, o, o + s], 4, true); return out; };
  it('crossing lines are split where they meet', () => { const s: Seg[] = []; pushLine(s, [0, 50, 100, 50], 4); pushLine(s, [50, 0, 50, 100], 2); const n = nodeSegments(s); expect(n).toHaveLength(4); expect(chains(n)).toHaveLength(4); });
  it('faces of a divided square', () => { const s = sq(0, 100); pushLine(s, [50, 0, 50, 100], 4); const f = faces(nodeSegments(s)); expect(f).toHaveLength(2); for (const x of f) expect(Math.abs(x.area)).toBeCloseTo(5000, 5); });
  it('an island block becomes a hole in the one around it', () => { const f = faces(nodeSegments([...sq(0, 100), ...sq(40, 20)])), outer = f.find(x => x.rings.length === 2)!; expect(outer).toBeDefined(); expect(inPolygon(outer.rings, 10, 10)).toBe(true); expect(inPolygon(outer.rings, 50, 50)).toBe(false); });
  it('distance to shore grows evenly away from it', () => { const p = new Path().rect(20, 20, 60, 60), g = shoreField(p, { x0: 0, y0: 0, x1: 100, y1: 100 }, 1), at = (x: number, y: number) => Math.abs(g.z[Math.round((y - g.y0) / g.cell) * g.nx + Math.round((x - g.x0) / g.cell)]); expect(at(50, 50)).toBeCloseTo(30, -0.5); expect(at(5, 50)).toBeCloseTo(15, -0.5); });
});
describe('credits and references', () => {
  it('names the survey the heights came from', () => { expect(terrainCredit(['ned13', 'ned'])).toBe('Terrain: 3DEP data courtesy of the U.S. Geological Survey. Via AWS Terrain Tiles'); expect(terrainCredit(['eudem_dem_5deg_n45e005'])).toContain('Copernicus'); expect(terrainCredit(['nzlinz_1', 'gmted_x'])).toMatch(/GMTED2010.*Land Information New Zealand/); expect(terrainCredit(['someone_new'])).toContain('someone_new'); });
  it('a map reference reads back', () => { const r = { kind: 'lake' as const, lat: 43.6, lon: -71.34, radius: 2000 }; expect(parseRef(refId('lake', r))).toEqual(r); expect(parseRef('winnipesaukee')).toBeNull(); expect(parseRef('lake:99,1,1')).toBeNull(); });
  void F;
});
