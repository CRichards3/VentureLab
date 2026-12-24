import { describe, expect, it } from 'vitest';
import { itemNudge, lockBlockers, nudges, progress } from '../src/core/completeness';
import { ROOM_TEMPLATES, roomFromTemplate, roomsFromBaseline, uniqueName } from '../src/core/templates';
import { insp, item, photo } from './helpers';

describe('completeness', () => {
  it('counts checked items and photos', () => { expect(progress(insp('a', '2026-01-01', [item('A', 'good', { photos: [photo('1'), photo('2')] }), item('B', 'not_checked'), item('C', 'missing')]))).toEqual({ total: 3, checked: 2, withPhoto: 1, photos: 2, percent: 66 }); });
  it('never rounds an unfinished record up to 100%', () => { expect(progress(insp('a', '2026-01-01', [...Array.from({ length: 299 }, (_, k) => item(`i${k}`, 'good')), item('z', 'not_checked')])).percent).toBe(99); });
  it('leaves whole-room photos out of the condition count but still asks for the photo', () => { const i = insp('a', '2026-01-01', [item('V', 'not_checked', { view: true }), item('A', 'good', { photos: [photo('1')] })]); expect(progress(i)).toMatchObject({ total: 1, checked: 1, percent: 100 }); expect(nudges(i).map((n) => n.text)).toEqual(['No photo of the whole room yet']); });
  it('handles an empty record', () => { expect(progress({ rooms: [] }).percent).toBe(0); });
  it('asks for the right thing', () => {
    expect(itemNudge(item('A', 'damaged'))?.kind).toBe('photo_of_mark'); expect(itemNudge(item('A', 'missing'))?.text).toBe('Add a photo of where it was'); expect(itemNudge(item('A', 'good'))?.kind).toBe('photo');
    expect(itemNudge(item('A', 'good'), item('A', 'good', { photos: [photo('1')] }))?.kind).toBe('photo_to_match'); expect(itemNudge(item('A', 'marked', { photos: [photo('1')] }))?.kind).toBe('note');
    expect(itemNudge(item('A', 'marked', { photos: [photo('1')], note: 'x' }))).toBeNull(); expect(itemNudge(item('A', 'not_checked', { photos: [photo('1')] }))?.text).toMatch(/condition not recorded/);
  });
  it('puts marks without photos first and uses the earlier record', () => { const base = insp('a', '2026-01-01', [item('A', 'good', { photos: [photo('1')] })]), cur = insp('b', '2026-02-01', [item('A', 'good'), item('B', 'good'), item('C', 'damaged')]); expect(nudges(cur, base).map((n) => n.kind)).toEqual(['photo_of_mark', 'photo_to_match', 'photo']); });
  it('blocks locking only when there is nothing to lock', () => { expect(lockBlockers(insp('a', '2026-01-01', [item('A', 'not_checked')]))).toHaveLength(1); expect(lockBlockers(insp('a', '2026-01-01', [item('A', 'good'), item('B', 'not_checked')]))).toEqual([]); expect(lockBlockers({ ...insp('a', '2026-01-01', []), rooms: [] })).toEqual(['Add at least one room.']); });
});

describe('templates', () => {
  it('numbers repeated rooms', () => { const t = ROOM_TEMPLATES.find((x) => x.id === 'bedroom')!, a = roomFromTemplate(t, []), b = roomFromTemplate(t, [a]); expect([a.name, b.name, b.key]).toEqual(['Bedroom', 'Bedroom 2', 'bedroom-2']); expect(uniqueName('kitchen', ['Kitchen', 'Kitchen 2'])).toBe('kitchen 3'); });
  it('copies names and keys from an earlier record, never its findings', () => { const r = roomsFromBaseline(insp('a', '2026-01-01', [item('A', 'damaged', { note: 'n', photos: [photo('1')] })])); expect(r[0].items[0]).toMatchObject({ key: 'a', name: 'A', condition: 'not_checked', note: '', photos: [] }); });
  it('gives unique item keys within each template', () => { for (const t of ROOM_TEMPLATES) { const k = roomFromTemplate(t, []).items.map((i) => i.key); expect(new Set(k).size).toBe(k.length); } });
});
