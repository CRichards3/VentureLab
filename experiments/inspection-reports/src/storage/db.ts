import type { Inspection, PhotoBlob, Property } from '../core/types';
import type { Dataset } from '../core/backup';

const NAME = 'asfound', VERSION = 1;
type Store = 'properties' | 'inspections' | 'photos' | 'settings';
let dbp: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  return (dbp ??= new Promise((res, rej) => {
    let rq: IDBOpenDBRequest;
    try { rq = indexedDB.open(NAME, VERSION); } catch (e) { return rej(e); }
    rq.onupgradeneeded = () => {
      const d = rq.result;
      d.createObjectStore('properties', { keyPath: 'id' });
      d.createObjectStore('inspections', { keyPath: 'id' }).createIndex('propertyId', 'propertyId');
      d.createObjectStore('photos', { keyPath: 'id' });
      d.createObjectStore('settings');
    };
    rq.onsuccess = () => { rq.result.onversionchange = () => { rq.result.close(); dbp = null; }; res(rq.result); };
    rq.onerror = () => { dbp = null; rej(rq.error); };
    rq.onblocked = () => rej(new Error('Another tab is holding the storage open. Close it and reload.'));
  }));
}

/** Runs fn in one transaction and resolves only once it has been committed. */
async function tx<T>(stores: Store[], mode: IDBTransactionMode, fn: (s: (n: Store) => IDBObjectStore) => IDBRequest<T> | void): Promise<T> {
  const d = await open();
  return new Promise((res, rej) => {
    const t = d.transaction(stores, mode), rq = fn((n) => t.objectStore(n));
    t.oncomplete = () => res((rq ? rq.result : undefined) as T);
    t.onabort = t.onerror = () => rej(t.error ?? new Error('Storage write failed.'));
  });
}

export const db = {
  properties: () => tx<Property[]>(['properties'], 'readonly', (s) => s('properties').getAll()),
  inspections: () => tx<Inspection[]>(['inspections'], 'readonly', (s) => s('inspections').getAll()),
  photo: (id: string) => tx<PhotoBlob | undefined>(['photos'], 'readonly', (s) => s('photos').get(id)),
  photoIds: () => tx<IDBValidKey[]>(['photos'], 'readonly', (s) => s('photos').getAllKeys()),
  async photos(ids: string[]) {
    const m = new Map<string, PhotoBlob>();
    for (const id of ids) { const p = await db.photo(id); if (p) m.set(id, p); }
    return m;
  },
  putProperty: (p: Property) => tx<void>(['properties'], 'readwrite', (s) => { s('properties').put(p); }),
  /** Refuses to overwrite a locked record except to add addenda. */
  async putInspection(i: Inspection) {
    const cur = await tx<Inspection | undefined>(['inspections'], 'readonly', (s) => s('inspections').get(i.id));
    if (cur?.locked && (!i.locked || i.locked.fingerprint !== cur.locked.fingerprint || JSON.stringify(i.rooms) !== JSON.stringify(cur.rooms))) throw new Error('This record is locked and cannot be changed.');
    await tx<void>(['inspections'], 'readwrite', (s) => { s('inspections').put(i); });
  },
  putPhoto: (b: PhotoBlob) => tx<void>(['photos'], 'readwrite', (s) => { s('photos').put(b); }),
  deletePhotos: (ids: string[]) => tx<void>(['photos'], 'readwrite', (s) => { ids.forEach((id) => s('photos').delete(id)); }),
  deleteInspection: (i: Inspection) => tx<void>(['inspections', 'photos'], 'readwrite', (s) => {
    s('inspections').delete(i.id); i.rooms.forEach((r) => r.items.forEach((it) => it.photos.forEach((p) => s('photos').delete(p.id))));
  }),
  deleteProperty: (p: Property, list: Inspection[]) => tx<void>(['properties', 'inspections', 'photos'], 'readwrite', (s) => {
    s('properties').delete(p.id);
    for (const i of list) { s('inspections').delete(i.id); i.rooms.forEach((r) => r.items.forEach((it) => it.photos.forEach((q) => s('photos').delete(q.id)))); }
  }),
  write: (d: Dataset) => tx<void>(['properties', 'inspections', 'photos'], 'readwrite', (s) => {
    d.properties.forEach((x) => s('properties').put(x)); d.inspections.forEach((x) => s('inspections').put(x)); d.photos.forEach((x) => s('photos').put(x));
  }),
  wipe: () => tx<void>(['properties', 'inspections', 'photos', 'settings'], 'readwrite', (s) => { (['properties', 'inspections', 'photos', 'settings'] as Store[]).forEach((n) => s(n).clear()); }),
  setting: (k: string) => tx<any>(['settings'], 'readonly', (s) => s('settings').get(k)),
  setSetting: (k: string, v: unknown) => tx<void>(['settings'], 'readwrite', (s) => { s('settings').put(v, k); }),
  async all(): Promise<Dataset> {
    const [properties, inspections, photos] = [await db.properties(), await db.inspections(), await tx<PhotoBlob[]>(['photos'], 'readonly', (s) => s('photos').getAll())];
    return { properties, inspections, photos };
  },
};
