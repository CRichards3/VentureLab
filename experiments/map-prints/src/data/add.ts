/** Takes map data in Hachure's own format and makes it available to the drawings. */
import { strFromU8 } from 'fflate';
import { decodeBuildings, decodeLake, decodePlace, decodeTerrain } from './codec';
import { addBuildings } from './buildings'; import { addLake } from './lakes'; import { addPlace } from './places'; import { addTerrain } from './terrain';
export function addData(bytes: Uint8Array | ArrayBuffer): { kind: string; id: string; name: string } {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes); if (b.length < 8 || strFromU8(b.subarray(0, 4)) !== 'HCH1') throw new Error('That is not Hachure map data.'); const h = JSON.parse(strFromU8(b.subarray(8, 8 + new DataView(b.buffer, b.byteOffset).getUint32(4)))); 
  if (h.kind === 'place') addPlace(decodePlace(b)); else if (h.kind === 'buildings') addBuildings(decodeBuildings(b)); else if (h.kind === 'lake') addLake(decodeLake(b)); else if (h.kind === 'terrain') addTerrain(decodeTerrain(b)); else throw new Error(`Unknown map data: ${h.kind}`); return { kind: h.kind, id: h.id, name: h.name ?? '' };
}
