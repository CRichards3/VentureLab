import type { Inspection, PhotoBlob, Property, Stamp } from './types';
import { canonicalJson, sha256 } from './hash';

const utf8 = (s: string) => new TextEncoder().encode(s) as Uint8Array<ArrayBuffer>;

type Place = Pick<Property, 'address' | 'unit'>;

/** Everything that was fixed at the moment of locking. Addenda are dated separately and stay outside. */
export function sealedContent(i: Inspection, place: Place, lockedAt: Stamp) {
  const { id, type, date, inspector, tenants, tenantRemarks, rooms } = i;
  return { v: 1, id, type, date, inspector, tenants, tenantRemarks, rooms, address: place.address, unit: place.unit, lockedAt };
}

export const fingerprint = (i: Inspection, place: Place, lockedAt: Stamp) => sha256(utf8(canonicalJson(sealedContent(i, place, lockedAt))));

export async function lockInspection(i: Inspection, p: Place, at: Stamp): Promise<Inspection> {
  if (i.locked) throw new Error('This record is already locked.');
  return { ...i, locked: { at, fingerprint: await fingerprint(i, p, at), address: p.address, unit: p.unit }, updatedAt: at.utc };
}

/** Address to show for an inspection: the locked copy when there is one. */
export const placeOf = (i: Inspection, p: Place): Place => (i.locked ? { address: i.locked.address, unit: i.locked.unit } : p);

export interface IntegrityResult { ok: boolean; recordOk: boolean; badPhotos: string[]; missingPhotos: string[]; checked: number }

/** Recomputes the record fingerprint and every photo hash from what is stored now. */
export async function checkIntegrity(i: Inspection, blobs: Map<string, PhotoBlob>): Promise<IntegrityResult> {
  const badPhotos: string[] = [], missingPhotos: string[] = [];
  let checked = 0;
  for (const r of i.rooms) for (const it of r.items) for (const ph of it.photos) {
    const b = blobs.get(ph.id); checked++;
    if (!b) missingPhotos.push(ph.id);
    else if ((await sha256(b.data)) !== ph.sha256) badPhotos.push(ph.id);
  }
  const recordOk = !i.locked || (await fingerprint(i, i.locked, i.locked.at)) === i.locked.fingerprint;
  return { ok: recordOk && !badPhotos.length && !missingPhotos.length, recordOk, badPhotos, missingPhotos, checked };
}
