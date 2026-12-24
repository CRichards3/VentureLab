import type { Condition, Inspection, PhotoBlob, Property } from './types';
import { CONDITIONS } from './labels';
import { sha256 } from './hash';

export const BACKUP_FORMAT = 'asfound-backup';
export const BACKUP_VERSION = 1;

export interface Dataset { properties: Property[]; inspections: Inspection[]; photos: PhotoBlob[] }
export interface ImportReport { dataset: Dataset; badPhotos: number; missingPhotos: number }

export function toBase64(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}
export function fromBase64(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Pieces of the JSON text. Kept separate so a large photo set never has to exist as one string. */
export function* backupParts(d: Dataset, exportedAt: string): Generator<string> {
  yield `{"format":"${BACKUP_FORMAT}","version":${BACKUP_VERSION},"exportedAt":${JSON.stringify(exportedAt)},\n"properties":${JSON.stringify(d.properties)},\n"inspections":${JSON.stringify(d.inspections)},\n"photos":[`;
  let first = true;
  for (const p of d.photos) { yield `${first ? '' : ','}\n{"id":${JSON.stringify(p.id)},"mime":"${p.mime}","data":"${toBase64(p.data)}"}`; first = false; }
  yield '\n]}\n';
}

export class BackupError extends Error {}
const bad = (m: string): never => { throw new BackupError(m); };
const isStr = (v: unknown): v is string => typeof v === 'string';
const arr = (v: unknown, what: string): any[] => (Array.isArray(v) ? v : bad(`The backup is damaged: ${what} is not a list.`));
const stampOk = (s: any) => s && isStr(s.utc) && !Number.isNaN(Date.parse(s.utc)) && Number.isFinite(s.offsetMin);

function checkInspection(i: any): Inspection {
  const where = `inspection ${isStr(i?.id) ? i.id : '?'}`;
  if (!isStr(i?.id) || !isStr(i.propertyId) || !isStr(i.date) || !['move_in', 'move_out', 'routine'].includes(i.type)) bad(`The backup is damaged: ${where} is missing required details.`);
  if (![i.inspector, i.tenantRemarks, i.updatedAt].every(isStr) || !arr(i.tenants, 'tenants').every(isStr)) bad(`The backup is damaged: ${where} has invalid text fields.`);
  for (const r of arr(i.rooms, `rooms of ${where}`)) {
    if (![r?.id, r?.key, r?.name, r?.template].every(isStr)) bad(`The backup is damaged: a room in ${where} is incomplete.`);
    for (const it of arr(r.items, `items in ${r.name}`)) {
      if (![it?.id, it?.key, it?.name, it?.note].every(isStr) || !CONDITIONS.includes(it.condition as Condition)) bad(`The backup is damaged: an item in ${r.name} is invalid.`);
      for (const p of arr(it.photos, `photos of ${it.name}`)) if (!isStr(p?.id) || !/^[0-9a-f]{64}$/.test(p.sha256) || !stampOk(p.added)) bad(`The backup is damaged: a photo entry for ${it.name} is invalid.`);
    }
  }
  for (const a of arr(i.addenda, 'addenda')) if (!isStr(a?.text) || !stampOk(a.at) || !['landlord', 'tenant'].includes(a.by)) bad(`The backup is damaged: an addendum in ${where} is invalid.`);
  if (i.locked && (!stampOk(i.locked.at) || ![i.locked.fingerprint, i.locked.address, i.locked.unit].every(isStr))) bad(`The backup is damaged: the lock on ${where} is invalid.`);
  return i;
}

export async function parseBackup(text: string): Promise<ImportReport> {
  let j: any;
  try { j = JSON.parse(text); } catch { bad('This file is not a readable backup. It may be incomplete.'); }
  if (j?.format !== BACKUP_FORMAT) bad('This is not an Asfound backup file.');
  if (j.version !== BACKUP_VERSION) bad(`This backup uses format version ${j.version}. This copy of Asfound reads version ${BACKUP_VERSION}.`);
  const properties: Property[] = arr(j.properties, 'properties').map((p) => ([p?.id, p?.address, p?.unit, p?.createdAt, p?.updatedAt].every(isStr) ? p : bad('The backup is damaged: a property is incomplete.')));
  const inspections = arr(j.inspections, 'inspections').map(checkInspection), ids = new Set(properties.map((p) => p.id));
  for (const i of inspections) if (!ids.has(i.propertyId)) bad('The backup is damaged: an inspection has no property.');
  const photos: PhotoBlob[] = [];
  for (const p of arr(j.photos, 'photos')) {
    if (!isStr(p?.id) || !isStr(p.data)) bad('The backup is damaged: a photo is incomplete.');
    let data: Uint8Array<ArrayBuffer>;
    try { data = fromBase64(p.data); } catch { data = bad('The backup is damaged: a photo cannot be read.'); }
    if (data[0] !== 0xff || data[1] !== 0xd8) bad('The backup is damaged: a photo is not a JPEG.');
    photos.push({ id: p.id, mime: 'image/jpeg', data });
  }
  const byId = new Map(photos.map((p) => [p.id, p]));
  let badPhotos = 0, missingPhotos = 0;
  for (const i of inspections) for (const r of i.rooms) for (const it of r.items) for (const ph of it.photos) {
    const b = byId.get(ph.id);
    if (!b) missingPhotos++; else if ((await sha256(b.data)) !== ph.sha256) badPhotos++;
  }
  return { dataset: { properties, inspections, photos }, badPhotos, missingPhotos };
}

export interface MergePlan { write: Dataset; added: number; updated: number; kept: number }

/** Adds what is new. A locked record on this device is never replaced; an unlocked one is replaced only by a newer copy. */
export function planMerge(local: { properties: Property[]; inspections: Inspection[]; photoIds: Set<string> }, incoming: Dataset): MergePlan {
  const lp = new Map(local.properties.map((p) => [p.id, p])), li = new Map(local.inspections.map((i) => [i.id, i]));
  let added = 0, updated = 0, kept = 0;
  const inspections = incoming.inspections.filter((i) => {
    const l = li.get(i.id);
    if (!l) { added++; return true; }
    if (!l.locked && (i.locked || i.updatedAt > l.updatedAt)) { updated++; return true; }
    kept++; return false;
  });
  const properties = incoming.properties.filter((p) => { const l = lp.get(p.id); return !l || p.updatedAt > l.updatedAt; });
  const need = new Set(inspections.flatMap((i) => i.rooms.flatMap((r) => r.items.flatMap((it) => it.photos.map((p) => p.id)))));
  // Also restore photos that a kept record refers to but this device has lost.
  for (const i of local.inspections) for (const r of i.rooms) for (const it of r.items) for (const p of it.photos) need.add(p.id);
  return { write: { properties, inspections, photos: incoming.photos.filter((p) => need.has(p.id) && !local.photoIds.has(p.id)) }, added, updated, kept };
}
