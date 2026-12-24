import type { Inspection, Item, PhotoMeta, Room } from './types';

export type ChangeKind = 'changed' | 'note_differs' | 'one_side' | 'same' | 'view';

export interface PhotoPair { before?: PhotoMeta; after?: PhotoMeta }
export interface ItemDiff { roomKey: string; roomName: string; itemKey: string; itemName: string; kind: ChangeKind; before?: Item; after?: Item; pairs: PhotoPair[] }
export interface InspectionDiff { before: Inspection; after: Inspection; items: ItemDiff[]; counts: Record<ChangeKind, number> }

export const allPhotos = (i: Pick<Inspection, 'rooms'>) => i.rooms.flatMap((r) => r.items.flatMap((it) => it.photos.map((photo) => ({ room: r, item: it, photo }))));

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

/** Earlier visit first; ties fall back to when each was locked or last edited. */
export function orderPair(a: Inspection, b: Inspection): [Inspection, Inspection] {
  const k = (i: Inspection) => `${i.date}|${i.type === 'move_in' ? 0 : i.type === 'routine' ? 1 : 2}|${i.locked?.at.utc ?? i.updatedAt}`;
  return k(a) <= k(b) ? [a, b] : [b, a];
}

/** Explicit matches first, then leftover photos in the order they were taken. */
export function pairPhotos(before: PhotoMeta[], after: PhotoMeta[]): PhotoPair[] {
  const usedA = new Set<string>(), usedB = new Set<string>(), pairs: PhotoPair[] = [];
  for (const b of before) {
    const m = after.find((a) => a.matches === b.id && !usedA.has(a.id));
    if (m) { pairs.push({ before: b, after: m }); usedA.add(m.id); usedB.add(b.id); }
  }
  const restB = before.filter((p) => !usedB.has(p.id)), restA = after.filter((p) => !usedA.has(p.id));
  for (let i = 0; i < Math.max(restB.length, restA.length); i++) pairs.push({ before: restB[i], after: restA[i] });
  return pairs;
}

function match<T extends { key: string; name: string }>(xs: T[], ys: T[]): [T | undefined, T | undefined][] {
  const left = [...ys], out: [T | undefined, T | undefined][] = [];
  const take = (f: (y: T) => boolean) => { const i = left.findIndex(f); return i < 0 ? undefined : left.splice(i, 1)[0]; };
  const byKey = xs.map((x) => take((y) => y.key === x.key));
  xs.forEach((x, i) => out.push([x, byKey[i] ?? take((y) => norm(y.name) === norm(x.name))]));
  left.forEach((y) => out.push([undefined, y]));
  return out;
}

function classify(a?: Item, b?: Item): ChangeKind {
  if (a?.view || b?.view) return 'view';
  if (!a || !b || a.condition === 'not_checked' || b.condition === 'not_checked') return 'one_side';
  if (a.condition !== b.condition) return 'changed';
  return norm(a.note) !== norm(b.note) ? 'note_differs' : 'same';
}

const ORDER: ChangeKind[] = ['changed', 'note_differs', 'one_side', 'view', 'same'];

/** Changed items first. Inside each group the walking order of the visit is kept; nothing is ranked by severity. */
export function diffInspections(x: Inspection, y: Inspection): InspectionDiff {
  if (x.propertyId !== y.propertyId) throw new Error('Both inspections must be of the same property.');
  if (x.id === y.id) throw new Error('Choose two different inspections.');
  const [before, after] = orderPair(x, y), items: ItemDiff[] = [];
  for (const [ra, rb] of match<Room>(before.rooms, after.rooms)) {
    for (const [a, b] of match<Item>(ra?.items ?? [], rb?.items ?? [])) {
      items.push({
        roomKey: (ra ?? rb)!.key, roomName: (rb ?? ra)!.name, itemKey: (a ?? b)!.key, itemName: (b ?? a)!.name,
        kind: classify(a, b), before: a, after: b, pairs: pairPhotos(a?.photos ?? [], b?.photos ?? []),
      });
    }
  }
  const counts: Record<ChangeKind, number> = { changed: 0, note_differs: 0, one_side: 0, same: 0, view: 0 };
  items.forEach((i) => counts[i.kind]++);
  items.sort((p, q) => ORDER.indexOf(p.kind) - ORDER.indexOf(q.kind));
  return { before, after, items, counts };
}
