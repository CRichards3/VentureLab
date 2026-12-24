import { describe, expect, it } from 'vitest';
import { embedInches, holeConcrete, picketsFor, sticksFor, takeoff } from '../../src/engine/takeoff';
import { defaultBook, defaultRates } from '../../src/engine/book';
import { gate, optionFor, runFrom, site } from './helpers';
const T = (s: Parameters<typeof takeoff>[0], sys: string, p = {}) => takeoff(s, optionFor('Good', sys, p), defaultBook(), defaultRates());
const q = (t: ReturnType<typeof T>, id: string) => t.lines.find(l => l.id === id)?.qty ?? 0;
const run96 = runFrom([{ len: 96 }]);

describe('hand-worked: 96 ft of 6 ft pine privacy, 8 ft bays', () => {
  const t = T(site([run96]), 'wood-pine');
  it('13 posts, 8 ft stock (6 ft up, 2 ft down)', () => expect(q(t, 'post-4x4-8')).toBe(13));
  it('36 rail pieces + 5% = 38', () => expect(q(t, 'rail-8')).toBe(38));
  it('211 boards + 5% = 222', () => expect(q(t, 'picket-pine-6-6')).toBe(222)); // (96' + 3.5") / 5.5" = 210.1
  it('45 bags of 60 lb', () => expect(q(t, 'conc-60')).toBe(45)); // 13 x 1.4007 cu ft / 0.45 x 1.1 = 44.5
  it('nails and screws', () => { expect(q(t, 'nails')).toBe(2); expect(q(t, 'screws')).toBe(1); }); // 1,266 nails, 144 screws
  it('no gate or tear-out lines', () => expect(t.lines.some(l => l.group === 'Gates' || l.group === 'Tear-out and haul')).toBe(false));
  it('16 ft rails halve the count', () => expect(q(T(site([run96]), 'wood-pine', { railStockFt: 16 }), 'rail-16')).toBe(19)); // 18 + 5%
});
describe('hand-worked: 100 ft of 4 ft chain link, 10 ft bays, 4 ft gate in the middle', () => {
  const r = runFrom([{ len: 60 }, { len: 40, turn: 90 }]), t = T(site([r], [gate(r.segments[0]!.id, 20, 4)]), 'cl-galv');
  // side 1: 20 | gate | 60-20-4.2396=35.76 ; side 2: 40. bays 2+4+4. line posts 1+3+3. terminals: 2 ends, 1 corner, 2 gate
  it('posts', () => { expect(q(t, 'cl-line-6')).toBe(7); expect(q(t, 'cl-term-6')).toBe(3); expect(q(t, 'cl-gate-6')).toBe(2); });
  it('three pulls: 6 bars, 18 tension bands, 12 brace bands (top rail and bottom wire), 6 cups', () => { expect(q(t, 'cl-bar')).toBe(6); expect(q(t, 'cl-tband')).toBe(18); expect(q(t, 'cl-bband')).toBe(12); expect(q(t, 'cl-railend')).toBe(6); });
  it('caps: loop on line posts, dome on terminals', () => { expect(q(t, 'cl-loop')).toBe(7); expect(q(t, 'cl-dome')).toBe(5); });
  it('95.8 ft = 2 rolls, 5 rails', () => { expect(q(t, 'cl-fabric-galv-4')).toBe(2); expect(q(t, 'cl-rail')).toBe(5); });
  it('ties: 7 x 4 + 64 = 92, one bag', () => expect(q(t, 'cl-ties')).toBe(1));
});
describe('hand-worked: vinyl with a short bay and a double gate', () => {
  const r = runFrom([{ len: 60 }]), t = T(site([r], [gate(r.segments[0]!.id, 24, 10, 'double')]), 'vinyl-privacy');
  // 24 = 3 panels; gate 10'5"; rest 25'7" = 3 x 8 + 1'7" -> last two share 9'7"
  it('7 panels', () => expect(q(t, 'vy-panel-6')).toBe(7));
  it('posts, caps, stiffeners', () => { expect(q(t, 'vy-post-9')).toBe(9); expect(q(t, 'vy-cap')).toBe(9); expect(q(t, 'vy-insert')).toBe(2); });
  it('gate parts for two leaves', () => { expect(q(t, 'vy-gate')).toBe(10); expect(q(t, 'gate-hinges')).toBe(2); expect(q(t, 'gate-latch')).toBe(1); expect(q(t, 'gate-drop')).toBe(1); });
  it('no bay under the minimum', () => expect(Math.min(...t.layout.stretches.flatMap(s => s.bays))).toBeGreaterThan(4));
});
describe('rules', () => {
  it('embed: third of height, 24 in floor, frost wins', () => { expect(embedInches(4, 0)).toBe(24); expect(embedInches(6, 0)).toBe(24); expect(embedInches(8, 0)).toBe(32); expect(embedInches(6, 42)).toBe(42); });
  it('concrete in a 12 in hole round a 4x4, 24 in deep', () => expect(holeConcrete(12, 24, 3.5, true)).toBeCloseTo(1.4007, 3));
  it('pickets: butted, gapped, overlapped', () => { expect(picketsFor(8, 5.5, 0)).toBe(18); expect(picketsFor(8, 3.5, 2.5)).toBe(17); expect(picketsFor(8, 5.5, -1.5)).toBe(24); expect(picketsFor(0, 5.5, 0)).toBe(0); });
  it('cut plan reuses offcuts', () => { expect(sticksFor([8, 8, 8], 8)).toBe(3); expect(sticksFor([4, 4, 4, 4], 8)).toBe(2); expect(sticksFor([5, 5, 3, 3], 8)).toBe(2); expect(sticksFor([10], 8)).toBe(2); expect(sticksFor([], 8)).toBe(0); });
  it('frost depth buys longer posts and more concrete', () => { const a = T(site([run96]), 'wood-pine'), b = T(site([run96], [], { frostDepthIn: 42 }), 'wood-pine'); expect(q(b, 'post-4x4-10')).toBe(13); expect(q(b, 'conc-60')).toBeGreaterThan(q(a, 'conc-60')); });
  it('posts nobody stocks are an error', () => expect(T(site([run96], [], { frostDepthIn: 96 }), 'vinyl-privacy').issues.map(i => i.code)).toContain('post-too-long'));
  it('tear-out makes loads and labor', () => { const r = runFrom([{ len: 100, tearOut: 'wood' }, { len: 50 }]), t = T(site([r]), 'wood-pine'); expect(t.tearFt).toBeCloseTo(100); expect(q(t, 'dump')).toBe(2); expect(q(t, 'lab-tear')).toBe(8.5); }); // 100 x .05 + 14 x .25
  it('plumb boards on a slope count level distance', () => { const f = (s: number) => q(T(site([runFrom([{ len: 100, slopePct: s }])]), 'wood-pine', { wastePct: 0 }), 'picket-pine-6-6'); expect(f(0)).toBe(219); expect(f(75)).toBe(176); });
  it('overrides change the charge and say so', () => { const o = optionFor('Good', 'wood-pine'); o.qtyOverrides = { 'post-4x4-8': 15 }; const l = takeoff(site([run96]), o, defaultBook(), defaultRates()).lines.find(l => l.id === 'post-4x4-8')!; expect([l.qty, l.calcQty, l.overridden, l.cents]).toEqual([15, 13, true, 15 * 1300]); expect(l.why.at(-1)).toContain('You changed this'); });
  it('a missing price is an error, not a free item', () => { const b = defaultBook(); delete b['rail-8']; expect(takeoff(site([run96]), optionFor('Good', 'wood-pine'), b, defaultRates()).issues.some(i => i.code === 'no-price' && i.level === 'error')).toBe(true); });
  it('every line explains itself', () => { for (const sys of ['wood-pine', 'wood-bob', 'wood-picket', 'cl-black', 'vinyl-privacy']) { const r = runFrom([{ len: 50, tearOut: 'other' }, { len: 30, turn: 90, slopePct: 10 }]); T(site([r], [gate(r.segments[0]!.id, 10, 12, 'double')]), sys).lines.forEach(l => { expect(l.why.length).toBeGreaterThan(0); expect(l.why.join(' ')).not.toMatch(/NaN|undefined|Infinity/); expect(l.unitCents).toBeGreaterThan(0); }); } });
});
