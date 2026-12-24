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

const FORMAT = 3; // raise when the builder changes, so old files are made again
export interface Service { fetch(ref: DataRef, name?: { name?: string; region?: string }): Promise<Uint8Array>; load(ref: DataRef): Promise<void>; store: TileStore; timings: Map<string, number> }
export function openService(cacheDir: string, opt: { offline?: boolean } = {}): Service {
  const store = openStore(cacheDir, opt), pending = new Map<string, Promise<Uint8Array>>(), timings = new Map<string, number>();
  const file = (ref: DataRef) => join(cacheDir, 'built', `${refId(ref.kind, ref).replace(/[:,]/g, '_')}.v${FORMAT}.bin`);
  const fetchData = (ref: DataRef) => {
    const id = refId(ref.kind, ref), on = pending.get(id); if (on) return on;
    const p = (async () => { const f = file(ref), hit = await readMaybe(f); if (hit) return new Uint8Array(hit); const t = performance.now(); const b = ref.kind === 'place' ? encodePlace(await buildPlace(store, ref)) : ref.kind === 'buildings' ? encodeBuildings(await buildBuildings(store, ref)) : ref.kind === 'lake' ? encodeLake(await buildLake(store, ref)) : encodeTerrain(await buildTerrain(store, ref)); await saveFile(f, b); timings.set(id, performance.now() - t); return b; })().finally(() => pending.delete(id));
    pending.set(id, p); return p;
  };
  return { store, timings, fetch: fetchData, async load(ref) { const b = await fetchData(ref); if (ref.kind === 'place') addPlace(decodePlace(b)); else if (ref.kind === 'buildings') addBuildings(decodeBuildings(b)); else if (ref.kind === 'lake') addLake(decodeLake(b)); else addTerrain(decodeTerrain(b)); } };
}
