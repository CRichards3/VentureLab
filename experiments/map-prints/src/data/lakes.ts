import type { LL } from '../engine/geo';
import { fromDataUri, type Feature } from './bin';
import { decodeLake } from './codec';
import { NeedsData, parseRef } from './need';
/** One whole lake, however many tiles it crosses. Metres around lat/lon, y north. */
export interface Lake extends LL { id: string; name: string; /** half size of the lake's own box */ hx: number; hy: number; /** half side of the square the roads and other water cover */ reach: number; /** shore first, then every island */ shape: Feature; area: number; /** length of shore, islands included */ shore: number; islands: number; others: Feature[]; roads: Feature[][]; sources: string[]; release: string }
export interface LakeMeta extends LL { id: string; name: string; region: string; spot: LL }
const files = import.meta.glob('./lakes/*.bin', { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
/** built into the page; `spot` is an open point on the shore, there only so a sample has somewhere to point */
export const LAKES: LakeMeta[] = [
  { id: 'winnipesaukee', name: 'Lake Winnipesaukee', region: 'New Hampshire', lat: 43.6, lon: -71.34, spot: { lat: 43.6655, lon: -71.4085 } },
  { id: 'squam', name: 'Squam Lake', region: 'New Hampshire', lat: 43.76, lon: -71.53, spot: { lat: 43.7446, lon: -71.5507 } },
];
const cache = new Map<string, Lake>(), added = new Set<string>();
export function addLake(l: Lake) { cache.set(l.id, l); added.delete(l.id); added.add(l.id); if (added.size > 8) { const o = added.values().next().value!; added.delete(o); cache.delete(o); } return l; }
export function loadLake(id: string): Lake {
  const hit = cache.get(id); if (hit) return hit; const ref = parseRef(id); if (ref) throw new NeedsData(ref); const m = LAKES.find(l => l.id === id); if (!m) throw new Error(`No baked lake called ${id}`);
  const l = { ...decodeLake(fromDataUri(files[`./lakes/${id}.bin`])), id, name: m.name }; cache.set(id, l); return l;
}
export const heldLake = (id: string) => cache.get(id);
