import type { LL } from '../engine/geo';
export type DataKind = 'place' | 'buildings' | 'terrain' | 'lake';
/** A square of the Earth that a drawing needs. `radius` is half the side, in metres; for a lake, how far from the point to look for it. */
export interface DataRef extends LL { kind: DataKind; radius: number }
/** Data fetched for one order is named after where it is, for example `place:40.74110,-73.98970,5000`. */
export const refId = (kind: DataKind, r: { lat: number; lon: number; radius: number }) => `${kind}:${r.lat.toFixed(5)},${r.lon.toFixed(5)},${Math.round(r.radius)}`;
export function parseRef(id: string): DataRef | null {
  const m = id.match(/^(place|buildings|terrain|lake):(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),(\d+)$/); if (!m) return null; const lat = +m[2], lon = +m[3], radius = +m[4]; return Math.abs(lat) <= 85 && Math.abs(lon) <= 180 && radius >= 200 && radius <= 200000 ? { kind: m[1] as DataKind, lat, lon, radius } : null;
}
/** Thrown by a drawing when the map it needs is not in memory. The caller fetches `ref` and tries again. */
export class NeedsData extends Error { constructor(public ref: DataRef) { super('This place is not built into the page. Start Hachure with “npm start” to draw anywhere.'); this.name = 'NeedsData'; } }
