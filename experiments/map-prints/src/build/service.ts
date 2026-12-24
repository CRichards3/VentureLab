/** Asks for map data by reference. Finished pieces are kept on disk, so an order can be made again without the network. */
import { join } from 'node:path';
import { encodeBuildings, encodeLake, encodePlace, encodeTerrain, decodeBuildings, decodeLake, decodePlace, decodeTerrain } from '../data/codec';
import { addBuildings } from '../data/buildings';
import { addLake } from '../data/lakes';
import { addPlace } from '../data/places';
import { addTerrain } from '../data/terrain';
import { refId, type DataRef } from '../data/need';
import { buildBuildings, buildPlace } from './place';
import { buildTerrain } from './terrain';
import { buildLake } from './lake';
import { openStore, readMaybe, saveFile, type TileStore } from './tiles';

/** raise a number when that builder changes, so old files are made again */
const FORMAT: Record<DataRef['kind'], number> = { place: 3, buildings: 3, terrain: 3, lake: 5 };
export interface Service { fetch(ref: DataRef, name?: { name?: string; region?: string }): Promise<Uint8Array>; load(ref: DataRef): Promise<void>; /** the name a finished piece is saved under */ fileName(ref: DataRef): string; store: TileStore; timings: Map<string, number> }
export function openService(cacheDir: string, opt: { offline?: boolean; /** folders with map data saved beside earlier orders; looked in first */ extracts?: string[] } = {}): Service {
  const store = openStore(cacheDir, opt), pending = new Map<string, Promise<Uint8Array>>(), timings = new Map<string, number>();
  const fileName = (ref: DataRef) => `${refId(ref.kind, ref).replace(/[:,]/g, '_')}.v${FORMAT[ref.kind]}.bin`, file = (ref: DataRef) => join(cacheDir, 'built', fileName(ref));
  const fetchData = (ref: DataRef) => {
    const id = refId(ref.kind, ref), on = pending.get(id); if (on) return on;
    const p = (async () => { for (const x of opt.extracts ?? []) { const kept = await readMaybe(join(x, fileName(ref))); if (kept) return new Uint8Array(kept); } const f = file(ref), hit = await readMaybe(f); if (hit) return new Uint8Array(hit); const t = performance.now(); const b = ref.kind === 'place' ? encodePlace(await buildPlace(store, ref)) : ref.kind === 'buildings' ? encodeBuildings(await buildBuildings(store, ref)) : ref.kind === 'lake' ? encodeLake(await buildLake(store, ref)) : encodeTerrain(await buildTerrain(store, ref)); await saveFile(f, b); timings.set(id, performance.now() - t); return b; })().finally(() => pending.delete(id));
    pending.set(id, p); return p;
  };
  return { store, timings, fileName, fetch: fetchData, async load(ref) { const b = await fetchData(ref); if (ref.kind === 'place') addPlace(decodePlace(b)); else if (ref.kind === 'buildings') addBuildings(decodeBuildings(b)); else if (ref.kind === 'lake') addLake(decodeLake(b)); else addTerrain(decodeTerrain(b)); } };
}
