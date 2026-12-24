import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { at, buildTrack, climb, clock, splits } from '../src/engine/track';
import { parseGpx } from '../src/engine/gpx';
const D = 1000 / 111195.08; // one km of latitude, degrees, on the sphere used
const line = (n: number, f: (i: number) => any = () => ({})) => Array.from({ length: n }, (_, i) => ({ lat: i * D * 0.1, lon: 0, ...f(i) })); // every 100 m
describe('distance and elevation', () => {
  it('adds up', () => expect(buildTrack(line(51)).length).toBeCloseTo(5000, 0));
  it('ignores jitter but counts real climbs', () => { expect(climb([10, 11, 10, 11, 10, 11]).gain).toBe(0); const c = climb([0, 5, 10, 4, 9]); expect(c.gain).toBe(15); expect(c.loss).toBe(6); });
  it('fills elevation gaps by distance', () => { const t = buildTrack(line(5, i => (i === 0 ? { ele: 0 } : i === 4 ? { ele: 40 } : {}))); expect(t.ele[1]).toBeCloseTo(10, 3); expect(t.ele[2]).toBeCloseTo(20, 3); });
  it('drops a single GPS spike', () => { const p = line(21); p[10] = { lat: 5, lon: 5 } as any; expect(buildTrack(p).length).toBeCloseTo(2000, 0); });
  it('refuses a route that never moves', () => expect(() => buildTrack([{ lat: 1, lon: 1 }, { lat: 1, lon: 1 }])).toThrow(/never moves/));
  it('time never runs backwards', () => { const t = buildTrack(line(4, i => ({ t: [0, 30, 20, 60][i] }))); expect(t.time).toEqual([0, 30, 30, 60]); });
});
describe('splits', () => {
  const t = buildTrack(line(26, i => ({ t: i * 30, ele: i * 2 }))); // 2.5 km at 5:00/km
  it('full splits plus the tail', () => { const s = splits(t, 'km'); expect(s.map(x => x.full)).toEqual([true, true, false]); expect(s[2].dist).toBeCloseTo(500, 0); for (const x of s) expect(x.pace).toBeCloseTo(300, 0); expect(s.reduce((a, x) => a + x.seconds!, 0)).toBeCloseTo(750, 3); });
  it('miles', () => { const s = splits(t, 'mi'); expect(s).toHaveLength(2); expect(s[0].dist).toBeCloseTo(1609.344, 1); expect(s[0].pace).toBeCloseTo(482.8, 0); });
  it('no timestamps means no pace', () => expect(splits(buildTrack(line(20)), 'km')[0].pace).toBeUndefined());
  it('interpolates between points', () => { expect(at(t, t.dist, 1234)).toBeCloseTo(1234, 6); expect(at(t, t.ele, 1e9)).toBe(50); });
  it('the sample marathon is 42.2 km with 42 full splits', () => { const m = buildTrack(parseGpx(readFileSync('samples/made-up-marathon.gpx', 'utf8')).points), s = splits(m, 'km'); expect(m.length / 1000).toBeCloseTo(42.2, 1); expect(s.filter(x => x.full)).toHaveLength(42); expect(s.reduce((a, x) => a + x.dist, 0)).toBeCloseTo(m.length, 3); });
  it('clock', () => { expect(clock(59.6)).toBe('1:00'); expect(clock(3661)).toBe('1:01:01'); expect(clock(65, true)).toBe('0:01:05'); });
});
