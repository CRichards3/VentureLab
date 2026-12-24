import { useSyncExternalStore } from 'react';
import { compose, emptyBrief } from '../engine/compose';
import { DIRS } from '../engine/directions/meta';
import { FRAME } from '../engine/types';
import type { Brief, Look, Photo, Project, Scene } from '../engine/types';
/** One project in memory, a history to undo through, and an automatic copy in this browser (IndexedDB). Nothing is uploaded. */
export const uid = () => Math.random().toString(36).slice(2, 9);
export const blank = (): Project => ({ version: 2, id: uid(), brief: emptyBrief(), photos: [], look: { direction: 'atelier', format: '9:16', duration: 15, seed: 1, music: true }, scenes: [] });
export interface State { p: Project; past: Project[]; future: Project[]; /** details changed after scenes were edited by hand */ stale: boolean; saved: 'yes' | 'saving' | 'no' }
let s: State = { p: blank(), past: [], future: [], stale: false, saved: 'yes' }, lastTag = '', lastAt = 0; const subs = new Set<() => void>();
const emit = (n: Partial<State>) => { s = { ...s, ...n }; subs.forEach((f) => f()); };
export const useStore = <X,>(f: (s: State) => X): X => useSyncExternalStore((c) => (subs.add(c), () => subs.delete(c)), () => f(s));
export const state = () => s;
/** Photos can be removed while a hand-edited scene still points at them. Those scenes fall back to the main photo. */
export function repair(p: Project): Project { const ids = new Set(p.photos.map((x) => x.id)), hero = (p.photos.find((x) => x.role === 'hero') ?? p.photos[0])?.id; if (!hero) return { ...p, scenes: [] }; return { ...p, scenes: p.scenes.map((sc) => { const l = sc.photoIds.filter((i) => (i === '@logo' ? !!p.look.logo : ids.has(i))); return { ...sc, photoIds: l.some((i) => i !== '@logo') ? l : [hero, ...l], items: sc.items.map((i) => (i.photoId && !ids.has(i.photoId) ? { ...i, pin: undefined, photoId: undefined } : i)) }; }) }; }
function commit(p: Project, tag = '', stale = s.stale) { const now = Date.now(), join = tag && tag === lastTag && now - lastAt < 1200; lastTag = tag; lastAt = now; emit({ p, past: join ? s.past : [...s.past, s.p].slice(-60), future: [], stale, saved: 'saving' }); later(); }
const build = (p: Project): Project => (p.edited ? repair(p) : { ...p, scenes: compose(p.brief, p.photos, p.look) });
export const act = {
  brief(b: Partial<Brief>, tag = 'brief:' + Object.keys(b).join()) { commit(build({ ...s.p, brief: { ...s.p.brief, ...b } }), tag, !!s.p.edited); },
  photos(photos: Photo[], tag = '') { if (photos.length && !photos.some((x) => x.role === 'hero')) { const i = Math.max(0, photos.findIndex((x) => x.cutout)); photos = photos.map((x, j) => (j === i ? { ...x, role: 'hero' } : x)); } commit(build({ ...s.p, photos }), tag, !!s.p.edited); },
  photo(id: string, x: Partial<Photo>, tag = '') { let l = s.p.photos.map((q) => (q.id === id ? { ...q, ...x } : q)); if (x.role === 'hero') l = l.map((q) => (q.id !== id && q.role === 'hero' ? { ...q, role: q.cutout ? 'angle' : 'lifestyle' } : q)); act.photos(l, tag); },
  look(l: Partial<Look>, tag = '') { const rebuild = l.seed !== undefined; let p = { ...s.p, look: { ...s.p.look, ...l } }; if (p.edited && l.duration) { const k = l.duration / s.p.look.duration; p = { ...p, scenes: p.scenes.map((x) => ({ ...x, beats: Math.max(2, Math.round(x.beats * k)) })) }; } commit(rebuild ? build({ ...p, edited: undefined }) : build(p), tag, rebuild ? false : s.stale); },
  scenes(scenes: Scene[], tag = '') { commit({ ...s.p, scenes, edited: true }, tag); },
  rebuild() { commit(build({ ...s.p, edited: undefined }), '', false); },
  proof(key: string, v: string) { commit({ ...s.p, proof: { ...s.p.proof, [key]: v } }, 'proof:' + key); },
  undo() { const p = s.past.at(-1); if (p) { lastTag = ''; emit({ p, past: s.past.slice(0, -1), future: [s.p, ...s.future], stale: false, saved: 'saving' }); later(); } },
  redo() { const p = s.future[0]; if (p) { lastTag = ''; emit({ p, past: [...s.past, s.p], future: s.future.slice(1), stale: false, saved: 'saving' }); later(); } },
  open(p: Project) { lastTag = ''; emit({ p: p.scenes?.length ? repair(p) : build(p), past: [], future: [], stale: false, saved: 'saving' }); later(); },
};
/** Accepts only a real project file, and fills in anything an older or hand-written one leaves out. */
export function parse(t: string): Project {
  let j: any; try { j = JSON.parse(t); } catch { throw new Error('That file is not a Specreel project.'); } if (j?.version !== 2 || !j.brief || !Array.isArray(j.photos)) throw new Error('That file is not a Specreel project.');
  if (j.photos.some((x: any) => typeof x?.src !== 'string' || !x.src.startsWith('data:image/'))) throw new Error('This project points at photos in a folder. Open the version saved from the studio, or start it from Samples.');
  if (!(j.look?.direction in DIRS) || !(j.look?.format in FRAME)) throw new Error('This project uses a style or shape this version does not have.'); const b = blank(); return { ...b, ...j, id: j.id || b.id, brief: { ...b.brief, ...j.brief, points: (j.brief.points ?? []).map((x: any) => ({ ...x, id: x.id || uid() })), specs: (j.brief.specs ?? []).map((x: any) => ({ ...x, id: x.id || uid() })) }, look: { ...b.look, ...j.look }, scenes: Array.isArray(j.scenes) ? j.scenes : [] };
}
/** A brief made by the website's order form: the customer's words go in the fields, their notes and sources in the description, and their photos are handed back to be cut out here. */
export function customerBrief(t: string): { project: Project; photos: { name: string; src: string }[] } | null {
  const p = parse(t) as Project & { customer?: any }, c = p.customer; if (!c) return null; const line = (k: string, v: unknown) => (typeof v === 'string' && v.trim() ? `${k}: ${v.trim()}` : ''), { customer: _, ...rest } = p;
  const notes = [line('From', [c.name, c.email].filter(Boolean).join(', ')), line('Wants', c.offer), line('Page', c.page), ...(Array.isArray(c.facts) ? c.facts.map((f: unknown) => line('Fact', f)) : []), line('Notes', c.notes)].filter(Boolean).join('\n');
  return { project: { ...rest, photos: [], scenes: [], edited: false, brief: { ...p.brief, description: notes } }, photos: p.photos.map((x) => ({ name: x.name || 'photo', src: x.src })) };
}
// --- autosave ---
const db = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('specreel', 1); r.onupgradeneeded = () => r.result.createObjectStore('p', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const run = async <X,>(m: IDBTransactionMode, f: (o: IDBObjectStore) => IDBRequest<X>): Promise<X> => { const d = await db(); try { return await new Promise<X>((ok, no) => { const t = d.transaction('p', m), r = f(t.objectStore('p')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
export interface Saved { id: string; at: number; name: string; project: Project }
let timer = 0; function later() { clearTimeout(timer); timer = window.setTimeout(save, 700); }
export async function save() { clearTimeout(timer); const p = s.p; if (!p.photos.length && !p.brief.name && !p.brief.brand) { emit({ saved: 'yes' }); return; } try { await run('readwrite', (o) => o.put({ id: p.id, at: Date.now(), name: title(p), project: p } satisfies Saved)); if (s.p === p) emit({ saved: 'yes' }); } catch { emit({ saved: 'no' }); } }
export const title = (p: Project) => p.brief.name.trim() || p.brief.brand.trim() || 'Untitled ad';
export const saved = async () => (await run<Saved[]>('readonly', (o) => o.getAll())).sort((a, b) => b.at - a.at);
export const forget = (id: string) => run('readwrite', (o) => o.delete(id) as IDBRequest<any>);
