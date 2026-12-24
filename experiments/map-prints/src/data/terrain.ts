import index from './terrain/index.json';
import { fromDataUri, inflateUri, Reader, readLayer, type Feature } from './bin';
import { decodeTerrain } from './codec';
import { NeedsData, parseRef } from './need';
import { localFrame, type LL } from '../engine/geo';
const files = import.meta.glob('./terrain/*.bin', { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
export interface TerrainMeta { id: string; name: string; region: string; lon: number; lat: number; hx: number; hy: number; nx: number; ny: number; cell: number; base: number; min: number; max: number; /** height step of the stored grid, metres */ zq?: number; /** stored in the newer format */ packed?: boolean; release?: string; sources?: string[] }
export interface Terrain extends TerrainMeta { /** metres, row 0 = north */ z: Float32Array; water: Feature[]; streams: Feature[] }
export const TERRAINS = Object.values(index.terrains) as unknown as TerrainMeta[];
const cache = new Map<string, Terrain>(), added = new Set<string>();
export function addTerrain(t: Terrain) { cache.set(t.id, t); added.delete(t.id); added.add(t.id); if (added.size > 8) { const old = added.values().next().value!; added.delete(old); cache.delete(old); } return t; }
export function terrainMeta(id: string): Pick<TerrainMeta, 'id' | 'name' | 'region' | 'lat' | 'lon' | 'hx' | 'hy'> { const m = TERRAINS.find(t => t.id === id) ?? cache.get(id); if (m) return m; const r = parseRef(id); if (!r) return TERRAINS[0]; return { id, name: '', region: '', lat: r.lat, lon: r.lon, hx: r.radius, hy: r.radius }; }
export function loadTerrain(id: string): Terrain {
  const hit = cache.get(id); if (hit) return hit; const ref = parseRef(id); if (ref) throw new NeedsData(ref);
  const m = TERRAINS.find(t => t.id === id); if (!m) throw new Error(`No baked terrain called ${id}`);
  const uri = files[`./terrain/${id}.bin`]; if (m.packed) { const t = { ...decodeTerrain(fromDataUri(uri)), id, name: m.name, region: m.region }; cache.set(id, t); return t; }
  const r = new Reader(inflateUri(uri)), { nx, ny } = m, z = new Float32Array(nx * ny);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const v = r.z(), i = y * nx + x; const l = x ? z[i - 1] : 0, u = y ? z[i - nx] : 0, d = x && y ? z[i - nx - 1] : 0; z[i] = v + l + u - d;
  }
  for (let i = 0; i < z.length; i++) z[i] += m.base;
  const t: Terrain = { ...m, z, water: readLayer(r, 2).features, streams: readLayer(r, 2).features }; cache.set(id, t); return t;
}
/** Any terrain already in memory (or built in) that covers `reach` metres around a point; otherwise asks for one, a little larger than needed. */
export function terrainNear(at: LL, reach: number): Terrain {
  const covers = (t: Pick<TerrainMeta, 'lat' | 'lon' | 'hx' | 'hy'>) => { const [x, y] = localFrame(t).fwd(at); return Math.abs(x) + reach <= t.hx * 1.01 && Math.abs(y) + reach <= t.hy * 1.01; }; let best: Terrain | undefined; for (const t of cache.values()) if (covers(t) && (!best || t.hx < best.hx)) best = t; if (best && (best.hx < reach * 4 || best.hx < 4000)) return best;
  const m = TERRAINS.find(t => covers(t) && t.hx < reach * 4); if (m) return loadTerrain(m.id); const q = reach < 8000 ? 500 : 1000; throw new NeedsData({ kind: 'terrain', lat: +at.lat.toFixed(4), lon: +at.lon.toFixed(4), radius: Math.max(1500, Math.ceil((reach * 1.15) / q) * q) });
}
/** Catmull-Rom sample at local metres (x east, y north) */
export function elevationAt(t: Terrain, x: number, y: number) {
  const gx = Math.max(0, Math.min(t.nx - 1.001, (x + t.hx) / t.cell)), gy = Math.max(0, Math.min(t.ny - 1.001, (t.hy - y) / t.cell));
  const i = Math.floor(gx), j = Math.floor(gy), u = gx - i, v = gy - j;
  const g = (a: number, b: number) => t.z[Math.max(0, Math.min(t.ny - 1, b)) * t.nx + Math.max(0, Math.min(t.nx - 1, a))];
  const c = (p0: number, p1: number, p2: number, p3: number, f: number) => p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)));
  const row = (b: number) => c(g(i - 1, b), g(i, b), g(i + 1, b), g(i + 2, b), u);
  return c(row(j - 1), row(j), row(j + 1), row(j + 2), v);
}
