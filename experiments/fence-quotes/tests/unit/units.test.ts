import { describe, expect, it } from 'vitest';
import { fmtFt, money, parseFeet } from '../../src/engine/units';
describe('reading lengths the way people type them', () => {
  it.each([['12', 12], ['12.5', 12.5], ["12'", 12], ["12'6", 12.5], ["12' 6\"", 12.5], ['12 6', 12.5], ['12ft 6in', 12.5], ['12 feet', 12], ['6in', 0.5], ["8' 3 1/2\"", 8 + 3.5 / 12], ['3 1/2"', 3.5 / 12], ['1/2"', 0.5 / 12], ['12’ 6”', 12.5], ['.5', 0.5]])('%s', (t, v) => expect(parseFeet(t)).toBeCloseTo(v, 9));
  it.each(['', 'abc', '-5', "12'6'7", '1e9x', '1/0'])('refuses %s', t => expect(parseFeet(t)).toBeNull());
});
describe('formatting', () => {
  it('writes feet and inches', () => { expect(fmtFt(12.5)).toBe("12' 6\""); expect(fmtFt(8)).toBe("8'"); expect(fmtFt(0.5)).toBe('6"'); expect(fmtFt(7.9999)).toBe("8'"); expect(fmtFt(8 + 3.5 / 12)).toBe("8' 3 1/2\""); });
  it('round trips to the half inch', () => { for (let i = 1; i < 400; i++) { const v = i / 24; expect(parseFeet(fmtFt(v))).toBeCloseTo(v, 9); } });
  it('money', () => { expect(money(123456)).toBe('$1,234.56'); expect(money(500000, true)).toBe('$5,000'); expect(money(-50)).toBe('-$0.50'); });
});
