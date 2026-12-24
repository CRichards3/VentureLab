import { useSyncExternalStore } from 'react';
import type { Choice } from './catalog';
/** Kept only in this browser. Nothing is sent anywhere. */
export type Stage = 'placed' | 'proof' | 'changes' | 'approved';
export interface Placed { id: string; when: string; name: string; email: string; items: Choice[]; total: number; stage: Stage; ask?: string }
interface State { basket: Choice[]; orders: Placed[] }
const KEY = 'hachure-practice-shop', EMPTY: State = { basket: [], orders: [] }; let state: State = EMPTY; const subs = new Set<() => void>();
try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (s && Array.isArray(s.basket) && Array.isArray(s.orders)) state = s; } catch { /* a full or blocked store only means the basket is not remembered */ }
export function set(f: (s: State) => State) { state = f(state); try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* see above */ } subs.forEach(s => s()); }
export const useShop = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => state);
export const nextId = () => `HP-${1001 + state.orders.length}`;
export const patch = (id: string, p: Partial<Placed>) => set(s => ({ ...s, orders: s.orders.map(o => (o.id === id ? { ...o, ...p } : o)) }));
export const clearAll = () => set(() => EMPTY);
