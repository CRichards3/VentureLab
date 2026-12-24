import { describe, expect, it } from 'vitest';
import { seeThrough } from '../src/engine/holes';
const grid = (rows: string[]) => rows.join('').split('').map((c) => (c === '#' ? 1 : 0));
describe('see-through area', () => {
  it('counts space shut in by a frame', () => expect(seeThrough(grid(['.....', '.###.', '.#.#.', '.###.', '.....']), 5, 5)).toBeCloseTo(1 / 8));
  it('ignores space open to the outside', () => expect(seeThrough(grid(['.....', '.#.#.', '.#.#.', '.###.', '.....']), 5, 5)).toBe(0));
  it('is zero for a solid product and an empty picture', () => { expect(seeThrough(grid(['###', '###']), 3, 2)).toBe(0); expect(seeThrough(grid(['...', '...']), 3, 2)).toBe(0); });
});
