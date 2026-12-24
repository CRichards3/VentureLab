import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { number } from '../engine/storyboard';
import type { Project } from '../engine/types';
/** Project state with undo. Saved in this browser only (IndexedDB, because photos outgrow localStorage). */
interface S { past: Project[]; now: Project; next: Project[]; tag: string; at: number }
type A = { type: 'set'; p: Project; tag: string } | { type: 'load'; p: Project } | { type: 'undo' } | { type: 'redo' };
const reduce = (s: S, a: A): S => {
  if (a.type === 'load') return { past: [], now: a.p, next: [], tag: '', at: 0 };
  if (a.type === 'undo') { const p = s.past.at(-1); return p ? { past: s.past.slice(0, -1), now: p, next: [s.now, ...s.next], tag: '', at: 0 } : s; }
  if (a.type === 'redo') { const n = s.next[0]; return n ? { past: [...s.past, s.now], now: n, next: s.next.slice(1), tag: '', at: 0 } : s; }
  const t = Date.now(); if (a.tag && a.tag === s.tag && t - s.at < 900) return { ...s, now: a.p, next: [], at: t }; return { past: [...s.past.slice(-60), s.now], now: a.p, next: [], tag: a.tag, at: t };
};
const db = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('specreel', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
export async function readSaved(): Promise<Project | null> { try { const d = await db(); return await new Promise((ok) => { const r = d.transaction('p').objectStore('p').get('current'); r.onsuccess = () => ok((r.result as Project) ?? null); r.onerror = () => ok(null); }); } catch { return null; } }
async function write(p: Project) { const d = await db(); await new Promise<void>((ok, no) => { const t = d.transaction('p', 'readwrite'); t.objectStore('p').put(p, 'current'); t.oncomplete = () => ok(); t.onerror = () => no(t.error); }); }
export function useProject(initial: Project) {
  const [s, d] = useReducer(reduce, { past: [], now: initial, next: [], tag: '', at: 0 }); const [saved, setSaved] = useState<'saved' | 'saving' | 'off'>('saved'); const first = useRef(true); const cur = useRef(s.now); cur.current = s.now;
  useEffect(() => { if (first.current) { first.current = false; return; } setSaved('saving'); const h = setTimeout(() => write(s.now).then(() => setSaved('saved'), () => setSaved('off')), 500); return () => clearTimeout(h); }, [s.now]);
  const edit = useCallback((f: (p: Project) => Project, tag = '') => { const p = f(cur.current); d({ type: 'set', p: { ...p, scenes: number(p.scenes) }, tag }); }, []);
  return { p: s.now, edit, load: (p: Project) => d({ type: 'load', p }), undo: () => d({ type: 'undo' }), redo: () => d({ type: 'redo' }), canUndo: s.past.length > 0, canRedo: s.next.length > 0, saved };
}
export type Edit = ReturnType<typeof useProject>['edit'];
let n = 0; export const uid = (k: string) => `${k}-${Date.now().toString(36)}${(n++).toString(36)}`;
export function validProject(x: unknown): x is Project { const p = x as Project; return !!p && p.version === 1 && Array.isArray(p.scenes) && Array.isArray(p.facts) && Array.isArray(p.photos) && !!p.product && !!p.brand && p.photos.every((q) => typeof q.src === 'string' && q.src.startsWith('data:image/')); }
export const blank = (): Project => ({ version: 1, id: uid('project'), product: { name: '', brand: '', description: '' }, facts: [], photos: [], brand: { ground: '#123a30', ink: '#fff6e9', accent: '#ffc02e', font: 'sofia' }, style: 'poster', scenes: [] });
