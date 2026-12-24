import { describe, expect, it } from 'vitest';
import { diffInspections, orderPair, pairPhotos } from '../src/core/diff';
import { insp, item, photo } from './helpers';

describe('diffInspections', () => {
  const a = insp('a', '2026-03-03', [item('Floor', 'good'), item('Walls', 'marked', { note: 'Scuff' }), item('Door', 'good'), item('Blind', 'good'), item('Sill', 'marked')]);
  const b = insp('b', '2027-02-28', [item('Floor', 'damaged'), item('Walls', 'marked', { note: 'Two scuffs' }), item('Door', 'good'), item('Blind', 'not_checked'), item('Sill', 'good'), item('Shelf', 'good')], { type: 'move_out' });
  const d = diffInspections(b, a);
  it('orders by date whichever way round they are passed', () => { expect([d.before.id, d.after.id]).toEqual(['a', 'b']); });
  it('classifies each kind of difference', () => { expect(Object.fromEntries(d.items.map((i) => [i.itemName, i.kind]))).toEqual({ Floor: 'changed', Sill: 'changed', Walls: 'note_differs', Blind: 'one_side', Shelf: 'one_side', Door: 'same' }); });
  it('lists changed items first, in walking order, whichever direction they changed', () => { expect(d.items.map((i) => i.itemName)).toEqual(['Floor', 'Sill', 'Walls', 'Blind', 'Shelf', 'Door']); });
  it('treats whole-room photos as pictures only', () => { const v = (c: string, ph: string) => insp(c, c === 'a' ? '2026-01-01' : '2026-02-01', [item('Whole room view', 'not_checked', { view: true, photos: [photo(ph)] })]); const r = diffInspections(v('a', '1'), v('b', '2')); expect(r.items[0]).toMatchObject({ kind: 'view', pairs: [{ before: { id: '1' }, after: { id: '2' } }] }); });
  it('counts add up', () => { expect(d.counts).toEqual({ changed: 2, note_differs: 1, one_side: 2, same: 1, view: 0 }); });
  it('ignores spacing and case in notes', () => { expect(diffInspections(insp('a', '2026-01-01', [item('X', 'marked', { note: 'Small  Chip ' })]), insp('b', '2026-02-01', [item('X', 'marked', { note: 'small chip' })])).counts.same).toBe(1); });
  it('matches renamed rooms by key and rebuilt lists by name', () => {
    const x = insp('a', '2026-01-01', [item('Floor', 'good')]), y = insp('b', '2026-02-01', [item('floor ', 'damaged', { key: 'other' })]); y.rooms[0].name = 'Lounge';
    const r = diffInspections(x, y); expect(r.items).toHaveLength(1); expect(r.items[0]).toMatchObject({ kind: 'changed', roomName: 'Lounge' });
  });
  it('keeps rooms that exist on one side only', () => { const y = insp('b', '2026-02-01', [item('Oven', 'good')]); y.rooms[0] = { ...y.rooms[0], key: 'kitchen', name: 'Kitchen' }; expect(diffInspections(insp('a', '2026-01-01', [item('Floor', 'good')]), y).counts.one_side).toBe(2); });
  it('refuses different properties and the same record twice', () => { expect(() => diffInspections(a, { ...b, propertyId: 'q' })).toThrow(/same property/); expect(() => diffInspections(a, a)).toThrow(/two different/); });
  it('puts move-in before move-out on the same date', () => { const o = insp('o', '2026-01-01', [], { type: 'move_out' }), i = insp('i', '2026-01-01', []); expect(orderPair(o, i)[0].id).toBe('i'); });
});

describe('pairPhotos', () => {
  it('uses explicit matches, then order', () => { expect(pairPhotos([photo('1'), photo('2'), photo('3')], [photo('x'), photo('y', '1')]).map((p) => [p.before?.id, p.after?.id])).toEqual([['1', 'y'], ['2', 'x'], ['3', undefined]]); });
  it('never uses one photo twice', () => { const r = pairPhotos([photo('1')], [photo('x', '1'), photo('y', '1')]); expect(r.map((p) => [p.before?.id, p.after?.id])).toEqual([['1', 'x'], [undefined, 'y']]); });
  it('handles empty sides', () => { expect(pairPhotos([], [])).toEqual([]); expect(pairPhotos([], [photo('x')])).toHaveLength(1); });
});
