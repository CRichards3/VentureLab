import { useSyncExternalStore } from 'react';
import type { Item, Project } from '../engine/types';
import { fromJson, toJson } from '../engine/serialize';

const KEY = 'backyard-studio.project', PHOTO = 'backyard-studio.photo';
interface State { project: Project | null; past: Project[]; future: Project[]; saved: 'ok' | 'failed'; photo: string | null }

function load(): State {
  let project: Project | null = null, photo: string | null = null;
  try { const t = localStorage.getItem(KEY); if (t) project = fromJson(t); photo = localStorage.getItem(PHOTO); } catch { /* unreadable storage: start clean */ }
  return { project, past: [], future: [], saved: 'ok', photo };
}
let state: State = load();
const subs = new Set<() => void>();
const emit = (s: State) => { state = s; subs.forEach((f) => f()); };
function persist(p: Project | null): 'ok' | 'failed' {
  try { if (p) localStorage.setItem(KEY, toJson(p)); else localStorage.removeItem(KEY); return 'ok'; } catch { return 'failed'; }
}
let lastKey = '', lastAt = 0;
/** `key` merges quick repeats of the same edit (typing, nudging) into one undo step. */
export function setProject(p: Project | null, key = '') {
  const now = Date.now(), merge = !!key && key === lastKey && now - lastAt < 1200;
  lastKey = key; lastAt = now;
  emit({ ...state, project: p, past: state.project && !merge ? [...state.past.slice(-59), state.project] : state.past, future: [], saved: persist(p) });
}
export const update = (f: (p: Project) => Project, key = '') => { if (state.project) setProject(f(state.project), key); };
export function undo() { const p = state.past.at(-1); if (!p || !state.project) return; lastKey = ''; emit({ ...state, project: p, past: state.past.slice(0, -1), future: [state.project, ...state.future], saved: persist(p) }); }
export function redo() { const p = state.future[0]; if (!p || !state.project) return; lastKey = ''; emit({ ...state, project: p, past: [...state.past, state.project], future: state.future.slice(1), saved: persist(p) }); }
export function setPhoto(d: string | null): boolean {
  let ok = true;
  try { if (d) localStorage.setItem(PHOTO, d); else localStorage.removeItem(PHOTO); } catch { ok = false; }
  emit({ ...state, photo: d });
  return ok;
}
export const getProject = () => state.project;
export const useStore = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state);

export const setItems = (items: Item[], key = '') => update((p) => ({ ...p, alternatives: p.alternatives.map((a) => (a.id === p.activeId ? { ...a, items } : a)) }), key);
