import index from './terrain/index.json';
import { inflateUri, Reader, readLayer, type Feature } from './bin';
const files = import.meta.glob('./terrain/*.bin', { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
export interface TerrainMeta { id: string; name: string; region: string; lon: number; lat: number; hx: number; hy: number; nx: number; ny: number; cell: number; base: number; min: number; max: number }
export interface Terrain extends TerrainMeta { /** metres, row 0 = north */ z: Float32Array; water: Feature[]; streams: Feature[] }
export const TERRAINS = Object.values(index.terrains) as unknown as TerrainMeta[];
const cache = new Map<string, Terrain>();
export function loadTerrain(id: string): Terrain {
  const hit = cache.get(id); if (hit) return hit;
  const m = TERRAINS.find(t => t.id === id); if (!m) throw new Error(`No baked terrain called ${id}`);
  const r = new Reader(inflateUri(files[`./terrain/${id}.bin`])), { nx, ny } = m, z = new Float32Array(nx * ny);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const v = r.z(), i = y * nx + x; const l = x ? z[i - 1] : 0, u = y ? z[i - nx] : 0, d = x && y ? z[i - nx - 1] : 0; z[i] = v + l + u - d;
  }
  for (let i = 0; i < z.length; i++) z[i] += m.base;
  const t: Terrain = { ...m, z, water: readLayer(r, 2).features, streams: readLayer(r, 2).features }; cache.set(id, t); return t;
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
