import { describe, expect, it } from 'vitest';
import { captionIssues, toSrt } from '../src/engine/film';
import { easeInOut, easeOut, expLerp, settle, track, window01 } from '../src/engine/time';
import { cubeSide, feetInches, pitchDepth, spentCubes, volume, WOMAN, yearsToSpend, kg } from '../src/films/scale-facts';

describe('time', () => {
  it('easings hit their endpoints', () => { for (const f of [easeInOut, easeOut, settle]) { expect(f(0)).toBeCloseTo(0, 6); expect(f(1)).toBe(1); } });
  it('exponential zoom is multiplicative', () => expect(expLerp(1, 100, .5)).toBeCloseTo(10));
  it('tracks hold outside their keys', () => { const k = [{ t: 1, v: 5 }, { t: 2, v: 9 }]; expect(track(k, 0)).toBe(5); expect(track(k, 9)).toBe(9); });
  it('windows are closed outside', () => { expect(window01(0, 1, 3)).toBe(0); expect(window01(2, 1, 3)).toBe(1); expect(window01(4, 1, 3)).toBe(0); });
});
describe('trillion film: every number shown or spoken', () => {
  it('cube sides', () => { expect(cubeSide(1e6)).toBeCloseTo(.224, 3); expect(cubeSide(1e9)).toBeCloseTo(2.24, 2); expect(cubeSide(1e12)).toBeCloseTo(22.4, 1); expect(feetInches(cubeSide(1e9))).toBe('7 ft 4 in'); expect(Math.floor(cubeSide(1e12) / .3048)).toBe(73); expect(cubeSide(1e12) / .3048).toBeCloseTo(73.6, 1); });
  it('mass', () => { expect(kg(1e6)).toBe(10); expect(kg(1e6) * 2.20462).toBeCloseTo(22, 0); });
  it('pitch', () => { expect(pitchDepth(1e9) * 1000).toBeCloseTo(1.58, 2); expect(pitchDepth(1e9)).toBeLessThan(.002); expect(pitchDepth(1e12)).toBeCloseTo(1.58, 2); expect(feetInches(pitchDepth(1e12))).toBe('5 ft 2 in'); expect(pitchDepth(1e12)).toBeLessThan(WOMAN); });
  it('spending', () => { expect(spentCubes(80)).toBeCloseTo(29.2, 1); expect(yearsToSpend(1e12)).toBeCloseTo(2737.9, 0); expect((yearsToSpend(1e12) - 80) / 100).toBeGreaterThan(26); });
  it('volume scales linearly', () => expect(volume(1e12) / volume(1e6)).toBeCloseTo(1e6, 3));
});
describe('captions', () => {
  it('formats SRT', () => expect(toSrt([{ t0: 1.5, t1: 62.25, text: 'a' }])).toBe('1\n00:00:01,500 --> 00:01:02,250\na\n'));
  it('flags fast and overlapping lines', () => expect(captionIssues([{ t0: 0, t1: 1, text: 'one two three four five' }, { t0: .5, t1: 9, text: 'x' }], 5)).toHaveLength(3));
});

import { BREAK_EVEN, COSTS, cupsPerDay, LEFT } from '../src/films/coffee-facts';
import { psiAtFeet } from '../src/films/isa';
import { simulate } from '../src/films/drum-sim';
describe('shop math film', () => {
  it('cups per day', () => { expect(LEFT).toBe(2.78); expect(cupsPerDay()).toEqual([54, 210, 221, 235, 247]); expect(BREAK_EVEN).toBe(247); });
  it('break-even cups cover the bills and one fewer does not', () => { const bills = COSTS.reduce((a, c) => a + c.month, 0) / 30; expect(BREAK_EVEN * LEFT).toBeGreaterThanOrEqual(bills); expect((BREAK_EVEN - 1) * LEFT).toBeLessThan(bills); });
});
describe('toilet film', () => it('pressures', () => { expect(psiAtFeet(0)).toBeCloseTo(14.7, 1); expect(psiAtFeet(8000)).toBeCloseTo(10.9, 1); expect(psiAtFeet(35000)).toBeCloseTo(3.46, 1); expect(psiAtFeet(8000) / psiAtFeet(35000)).toBeGreaterThan(3); }));
describe('marble simulation', () => {
  const o = { n: 300, r: 4, rings: [{ R: 100, gaps: [[1.57, 30]] as [number, number][] }, { R: 150, gaps: [[4, 30]] as [number, number][] }], spokes: [], wall: 8, cx: 200, cy: 200, floor: 420, width: 400, omega: 1.2, seconds: 5, fps: 20, startR: [0, 100] as [number, number], seed: 3, speed: 2 };
  const a = simulate(o);
  it('is deterministic', () => { const b = simulate(o); expect(b.escaped.at(-1)).toBe(a.escaped.at(-1)); expect(b.frames.at(-1)).toEqual(a.frames.at(-1)); });
  it('escapes only ever increase, and marbles stay in the world', () => { for (let i = 1; i < a.escaped.length; i++) expect(a.escaped[i]).toBeGreaterThanOrEqual(a.escaped[i - 1]); const f = a.frames.at(-1)!; for (let i = 0; i < o.n; i++) { expect(f[i * 2] / 32).toBeLessThanOrEqual(401); expect(f[i * 2 + 1] / 32).toBeLessThanOrEqual(421); } });
  it('a sealed drum leaks nothing', () => { const s = simulate({ ...o, rings: [{ R: 100, gaps: [] }] }); expect(s.escaped.at(-1)).toBe(0); });
});
