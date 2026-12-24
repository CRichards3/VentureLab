import { haversine, localFrame, type LL } from '../engine/geo';
import type { Feature } from './bin';
import { decodeBuildings } from './codec';
import { fromDataUri } from './bin';
import { NeedsData } from './need';
export interface Buildings extends LL { id: string; radius: number; /** metres around lat/lon, y north */ shapes: Feature[]; /** metres above ground; 0 = not recorded */ heights: number[]; sources: string[]; release: string }
const files = import.meta.glob('./buildings/*.bin', { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
const held: Buildings[] = []; let baked = false;
export function addBuildings(b: Buildings) { const i = held.findIndex(x => x.id === b.id); if (i >= 0) held.splice(i, 1); held.unshift(b); if (held.length > 24) held.pop(); }
const bakedAt = new Map<string, LL & { radius: number }>();
function bake() { if (baked) return; baked = true; for (const f of Object.keys(files)) { const [lat, lon, radius] = f.match(/([-\d.]+)_([-\d.]+)_(\d+)\.bin$/)!.slice(1).map(Number); bakedAt.set(f, { lat, lon, radius }); } }
/** Every building within `reach` metres of a spot, in the metre frame of `around`. */
export function buildingsNear(spot: LL, reach: number, around: LL): Buildings {
  bake(); const covers = (b: LL & { radius: number }) => haversine(b, spot) + reach <= b.radius * 1.02; let b = held.find(covers);
  if (!b) for (const [f, m] of bakedAt) if (covers(m)) { b = decodeBuildings(fromDataUri(files[f])); addBuildings(b); break; }
  if (!b) throw new NeedsData({ kind: 'buildings', lat: +spot.lat.toFixed(5), lon: +spot.lon.toFixed(5), radius: Math.ceil((reach * 1.12) / 100) * 100 });
  const [dx, dy] = localFrame(around).fwd(b); if (Math.abs(dx) + Math.abs(dy) < 0.05) return b;
  return { ...b, shapes: b.shapes.map(s => s.map(r => { const o = new Float64Array(r.length); for (let i = 0; i < r.length; i += 2) { o[i] = r[i] + dx; o[i + 1] = r[i + 1] + dy; } return o; })) };
}
