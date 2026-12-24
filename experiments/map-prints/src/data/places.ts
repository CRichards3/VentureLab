import index from './places/index.json';
import { inflateUri, Reader, readLayer, type Feature } from './bin';
import type { LL } from '../engine/geo';
const files = import.meta.glob('./places/*.bin', { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
export interface PlaceMeta { id: string; name: string; region: string; lon: number; lat: number; hx: number; hy: number; ring: number; spot: LL; spotName: string }
export interface Place extends PlaceMeta { streets: Feature[][]; ring_: Feature[][]; water: Feature[]; waterRing: Feature[]; parks: Feature[]; blocks: Feature[]; bearing: number[] }
/** default spots: well-known public places, only there so a print has somewhere to point */
const SPOT: Record<string, [number, number, string]> = {
  'san-francisco': [37.7596, -122.4269, 'Dolores Park'], paris: [48.8554, 2.3450, 'Pont Saint-Michel'], barcelona: [41.4036, 2.1744, 'Sagrada Família'],
  'new-york': [40.7308, -73.9973, 'Washington Square'], amsterdam: [52.3752, 4.8840, 'Westerkerk'], savannah: [32.0680, -81.0955, 'Forsyth Park'],
};
export const PLACES: PlaceMeta[] = Object.values(index.places).map((p: any) => ({ ...p, spot: { lat: SPOT[p.id][0], lon: SPOT[p.id][1] }, spotName: SPOT[p.id][2] }));
export const OVERTURE_RELEASE = index.release;
export const PLACE_TOLERANCE_M = 2.5;
const cache = new Map<string, Place>();
export function loadPlace(id: string): Place {
  const hit = cache.get(id); if (hit) return hit;
  const meta = PLACES.find(p => p.id === id); if (!meta) throw new Error(`No baked place called ${id}`);
  const r = new Reader(inflateUri(files[`./places/${id}.bin`])), q = index.quantum;
  const streets = [0, 1, 2, 3, 4, 5].map(() => readLayer(r, q).features), ring_ = [0, 1, 2, 3].map(() => readLayer(r, q).features);
  const water = readLayer(r, q).features, waterRing = readLayer(r, q).features, parks = readLayer(r, q).features, b = readLayer(r, q, true);
  const p: Place = { ...meta, streets, ring_, water, waterRing, parks, blocks: b.features, bearing: b.attr }; cache.set(id, p); return p;
}
