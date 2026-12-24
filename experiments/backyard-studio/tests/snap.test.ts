import { expect, it } from 'vitest';
import { DEFAULT_SITE, makeItem } from '../src/engine/defaults';
import { resizeFrom, snapLines, snapMove } from '../src/engine/snap';
import { bbox, footprint } from '../src/engine/geometry';

it('snaps a patio edge to the house wall and to the half-foot grid', () => {
  const p = makeItem('patio', 20, 6, { w: 13, h: 11 });
  const s = snapMove(p, 20.2, 5.8, { xs: [], ys: [0] });
  const b = bbox(footprint({ ...p, ...s }));
  expect(b.y0).toBeCloseTo(0); expect((b.x0 * 2) % 1).toBeCloseTo(0); expect(s.guides).toEqual([{ axis: 'y', at: 0 }]);
});
it('lines up with a neighbouring surface but not with itself', () => {
  const a = makeItem('patio', 10, 20, { w: 10, h: 10 }), b = makeItem('patio', 22, 20, { w: 10, h: 10 });
  const l = snapLines([a, b], new Set([b.id]), DEFAULT_SITE);
  expect(snapMove(b, 20.4, 20.3, l)).toMatchObject({ x: 20, y: 20 });
});
it('resizing holds the opposite corner still, turned or not', () => {
  for (const rot of [0, 90, 30]) {
    const p = makeItem('patio', 20, 20, { w: 10, h: 8, rot });
    const far = footprint(p)[0], q = resizeFrom(p, 1, 1, { x: 8, y: 7 }, 1, 0.5, false);
    expect(q.w).toBe(13); expect(q.h).toBe(11);
    expect(footprint(q)[0].x).toBeCloseTo(far.x); expect(footprint(q)[0].y).toBeCloseTo(far.y);
  }
});
