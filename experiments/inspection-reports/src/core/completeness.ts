import type { Inspection, Item, Room } from './types';
import { allPhotos } from './diff';

export type NudgeKind = 'photo_of_mark' | 'photo_to_match' | 'photo' | 'note' | 'unchecked';
export interface Nudge { roomId: string; itemId: string; roomName: string; itemName: string; kind: NudgeKind; text: string }
export interface Progress { total: number; checked: number; withPhoto: number; photos: number; percent: number }

export function roomProgress(r: Room): Progress {
  const conds = r.items.filter((i) => !i.view), total = conds.length, checked = conds.filter((i) => i.condition !== 'not_checked').length;
  const withPhoto = r.items.filter((i) => i.photos.length).length;
  return { total, checked, withPhoto, photos: r.items.reduce((n, i) => n + i.photos.length, 0), percent: total ? Math.floor((checked / total) * 100) : 0 };
}

export function progress(i: Pick<Inspection, 'rooms'>): Progress {
  const s = i.rooms.map(roomProgress).reduce((a, b) => ({ total: a.total + b.total, checked: a.checked + b.checked, withPhoto: a.withPhoto + b.withPhoto, photos: a.photos + b.photos }), { total: 0, checked: 0, withPhoto: 0, photos: 0 });
  return { ...s, percent: s.total ? Math.floor((s.checked / s.total) * 100) : 0 };
}

const NEEDS_NOTE = new Set(['marked', 'damaged', 'missing']);

/** The most useful single thing still missing for an item, or null. */
export function itemNudge(item: Item, baseline?: Item): { kind: NudgeKind; text: string } | null {
  if (item.view) return item.photos.length ? null : { kind: 'photo', text: 'No photo of the whole room yet' };
  if (item.condition === 'not_checked') return { kind: 'unchecked', text: item.photos.length ? 'Photo added, condition not recorded' : 'Not checked yet' };
  if (!item.photos.length) {
    if (item.condition === 'missing') return { kind: 'photo_of_mark', text: 'Add a photo of where it was' };
    if (NEEDS_NOTE.has(item.condition)) return { kind: 'photo_of_mark', text: `Recorded as ${item.condition}, no photo yet` };
    if (baseline?.photos.length) return { kind: 'photo_to_match', text: 'The earlier record has a photo; this one does not' };
    return { kind: 'photo', text: 'No photo yet' };
  }
  if (NEEDS_NOTE.has(item.condition) && !item.note.trim()) return { kind: 'note', text: 'Add a few words saying what and where' };
  return null;
}

const RANK: NudgeKind[] = ['photo_of_mark', 'unchecked', 'photo_to_match', 'note', 'photo'];

export function nudges(i: Inspection, baseline?: Inspection): Nudge[] {
  const base = new Map<string, Item>();
  baseline?.rooms.forEach((r) => r.items.forEach((it) => base.set(`${r.key}/${it.key}`, it)));
  return i.rooms
    .flatMap((r) => r.items.flatMap((it) => {
      const n = itemNudge(it, base.get(`${r.key}/${it.key}`));
      return n ? [{ roomId: r.id, itemId: it.id, roomName: r.name, itemName: it.name, ...n }] : [];
    }))
    .sort((a, b) => RANK.indexOf(a.kind) - RANK.indexOf(b.kind));
}

export function lockBlockers(i: Inspection): string[] {
  const out: string[] = [];
  if (!i.rooms.length) out.push('Add at least one room.');
  else if (!progress(i).checked) out.push('Record the condition of at least one item.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(i.date)) out.push('Set the inspection date.');
  return out;
}

export { allPhotos };
