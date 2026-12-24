import { useEffect, useState, useSyncExternalStore } from 'react';
import type { Inspection, Item, PhotoBlob, PhotoMeta, Property } from '../core/types';
import { db } from '../storage/db';
import { preparePhoto } from '../media/photo';

export interface State {
  status: 'loading' | 'ready' | 'failed';
  error?: string;
  properties: Property[];
  inspections: Inspection[];
  save: 'saved' | 'saving' | 'error';
  saveError?: string;
  lastBackup?: string;
  inspector: string;
}
let state: State = { status: 'loading', properties: [], inspections: [], save: 'saved', inspector: '' };
const subs = new Set<() => void>();
const set = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()); };
export const getState = () => state;
export const useStore = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, getState);

const msg = (e: unknown) => {
  const n = (e as Error)?.name;
  if (n === 'QuotaExceededError') return 'This device is out of storage space. Free some space, then try again. Nothing already saved was lost.';
  return (e as Error)?.message || 'Unknown storage error.';
};

export async function loadAll() {
  try {
    const [properties, inspections, lastBackup, inspector] = await Promise.all([db.properties(), db.inspections(), db.setting('lastBackup'), db.setting('inspector')]);
    set({ status: 'ready', properties, inspections, lastBackup, inspector: inspector ?? '', error: undefined });
  } catch (e) { set({ status: 'failed', error: msg(e) }); }
}

// Every write goes through one queue, so a slow save can never land after a newer one.
let queue: Promise<unknown> = Promise.resolve();
function write<T>(fn: () => Promise<T>): Promise<T> {
  set({ save: 'saving' });
  const p = queue.then(fn);
  queue = p.then(() => { if (!pending.size) set({ save: 'saved', saveError: undefined }); }, (e) => set({ save: 'error', saveError: msg(e) }));
  return p;
}
const pending = new Map<string, ReturnType<typeof setTimeout>>();
const flushOne = (id: string) => { clearTimeout(pending.get(id)); pending.delete(id); const i = state.inspections.find((x) => x.id === id); return i ? write(() => db.putInspection(i)) : Promise.resolve(); };
export const flush = async () => { await Promise.allSettled([...pending.keys()].map(flushOne)); await queue; };
if (typeof window !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') void flush(); });
  window.addEventListener('pagehide', () => void flush());
}

export async function saveProperty(p: Property) { await write(() => db.putProperty(p)); set({ properties: [...state.properties.filter((x) => x.id !== p.id), p] }); }
export async function addInspection(i: Inspection) {
  await write(() => db.putInspection(i)); set({ inspections: [...state.inspections, i] });
  if (i.inspector && i.inspector !== state.inspector) { set({ inspector: i.inspector }); await db.setSetting('inspector', i.inspector); }
}
/** Changes a draft in memory at once and stores it shortly after. Locked records are ignored here. */
export function edit(id: string, fn: (i: Inspection) => Inspection, delay = 0) {
  const cur = state.inspections.find((x) => x.id === id); if (!cur || cur.locked) return;
  const next = { ...fn(cur), updatedAt: new Date().toISOString() };
  set({ inspections: state.inspections.map((x) => (x.id === id ? next : x)), save: 'saving' });
  clearTimeout(pending.get(id)); pending.set(id, setTimeout(() => void flushOne(id).catch(() => {}), delay));
}
export const editItem = (id: string, itemId: string, fn: (i: Item) => Item, delay = 0) =>
  edit(id, (i) => ({ ...i, rooms: i.rooms.map((r) => ({ ...r, items: r.items.map((it) => (it.id === itemId ? fn(it) : it)) })) }), delay);

/** Writes a finished version (lock, addendum) straight through. */
export async function replaceInspection(i: Inspection) { await flush(); await write(() => db.putInspection(i)); set({ inspections: state.inspections.map((x) => (x.id === i.id ? i : x)) }); }
export async function removeInspection(i: Inspection) { await flush(); await write(() => db.deleteInspection(i)); set({ inspections: state.inspections.filter((x) => x.id !== i.id) }); }
export async function removeProperty(p: Property) {
  await flush(); const list = state.inspections.filter((i) => i.propertyId === p.id); await write(() => db.deleteProperty(p, list));
  set({ properties: state.properties.filter((x) => x.id !== p.id), inspections: state.inspections.filter((i) => i.propertyId !== p.id) });
}
export async function addPhotos(inspId: string, itemId: string, files: File[], matches?: string) {
  for (const f of files) {
    const { meta, blob } = await preparePhoto(f, matches);
    await write(() => db.putPhoto(blob));           // picture first, so a record never points at nothing
    editItem(inspId, itemId, (it) => ({ ...it, photos: [...it.photos, meta] })); await flushOne(inspId);
  }
}
export async function removePhotos(inspId: string, itemId: string, ids: string[]) {
  editItem(inspId, itemId, (it) => ({ ...it, photos: it.photos.filter((p) => !ids.includes(p.id)) })); await flushOne(inspId); await write(() => db.deletePhotos(ids)); dropUrls(ids);
}
export async function dropOrphans(ids: string[]) { await flush(); if (ids.length) await write(() => db.deletePhotos(ids)); dropUrls(ids); }
export async function noteBackup(at: string) { await db.setSetting('lastBackup', at); set({ lastBackup: at }); }
export async function wipe() { await flush(); await write(() => db.wipe()); dropUrls([...urls.keys()]); await loadAll(); }

// ---- pictures as object URLs ----
const urls = new Map<string, string>();
const dropUrls = (ids: string[]) => ids.forEach((id) => { const u = urls.get(id); if (u) URL.revokeObjectURL(u); urls.delete(id); });
export function usePhotoUrl(p?: Pick<PhotoMeta, 'id'>): string | null | undefined {
  const id = p?.id, [u, setU] = useState<string | null | undefined>(id ? urls.get(id) : undefined);
  useEffect(() => {
    if (!id) return; let on = true; const hit = urls.get(id); if (hit) { setU(hit); return; } setU(undefined);
    db.photo(id).then((b?: PhotoBlob) => {
      if (!on) return; if (!b) return setU(null);
      if (!urls.has(id)) urls.set(id, URL.createObjectURL(new Blob([b.data], { type: b.mime }))); setU(urls.get(id));
    }, () => on && setU(null));
    return () => { on = false; };
  }, [id]);
  return u;
}
export { msg as errorText };
