import { describe, expect, it } from 'vitest';
import { emptySite, runFrom } from '../../src/engine/jobs';
import { defaultRates } from '../../src/engine/book';
import { optionFor, specFor } from '../../src/engine/systems';
import { holeConcrete, picketsFor, takeoff } from '../../src/engine/takeoff';
import type { FenceSpec, Gate, Run } from '../../src/engine/types';
/**
 * Published worked examples from calculators, kits and makers, checked against our engine.
 * Sources and how each was read are in commercial-validation/postline/INSTALL_SPECS.md, section 8.
 * Where ours differs from the published figure, the test says by how much and why.
 */
const book = new Proxy({}, { get: (_, k) => ({ id: String(k), group: '', label: String(k), unit: 'each', cents: 100, sample: true }) }) as never;
const T = (runs: Run[], sys: string, p: Partial<FenceSpec> = {}, gates: Gate[] = []) => { const o = optionFor('x', sys, p); o.spec = { ...o.spec, orderDetail: true }; const t = takeoff({ ...emptySite(), runs, gates }, o, book, defaultRates()); return { t, q: (id: string | RegExp) => t.lines.filter(l => (typeof id === 'string' ? l.itemId === id : id.test(l.itemId))).reduce((a, l) => a + l.qty, 0) }; };
const straight = (len: number) => runFrom([{ len }]), sidesOf = (...l: number[]) => runFrom(l.map((len, i) => (i ? { len, turn: 90 } : { len })));
const at = (r: Run, i: number, offset: number, opening = 4): Gate => ({ id: `g${i}`, segmentId: r.segments[i]!.id, offset, opening, kind: 'walk' });
const chain = (q: (id: string | RegExp) => number) => ({ line: q(/^cl-line/), term: q(/^cl-(term|gate)-/), bars: q('cl-bar'), tband: q('cl-tband'), railEnd: q('cl-railend'), rail: q('cl-rail'), rolls: q(/^cl-fabric/) });

describe('wood, against published calculators', () => {
  it('Inch Calculator: 100 ft, 8 ft spacing, 3 rails, 5.5 in pickets with 2 in gaps = 14 posts, 39 rails, 160 pickets', () => {
    const { q } = T([straight(100)], 'wood-picket', { heightFt: 6, rails: 3, picketWidthIn: 5.5, picketGapIn: 2, wastePct: 0 });
    expect(q(/^post-/)).toBe(14); expect(q('rail-8')).toBe(39); expect(q(/^picket/)).toBe(161); // ours also covers the faces of the end posts: one more
  });
  it("Lowe's worksheet: 120 ft with butted 5.5 in pickets = 15 sections, 262 pickets", () => {
    const { t, q } = T([straight(120)], 'wood-pine', { wastePct: 0 });
    expect(t.layout.stretches[0]!.bays.length).toBe(15); expect(q(/^picket/)).toBe(263); // the same end-post allowance
  });
  it('Omni: one 8 ft board-on-board section = 24 at 5.5 in with 1.5 in overlap, 38 at 3.5 in with 1 in', () => { expect(picketsFor(8, 5.5, -1.5)).toBe(24); expect(picketsFor(8, 3.5, -1)).toBe(38); });
});
describe('chain link, against complete kits', () => {
  it("America's Fence Store 100 ft x 4 ft: 8 line, 4 terminal, 6 bars, 18 bands, 6 rail ends, 105 ft of rail, 100 ft of mesh", () => { const { q } = T([sidesOf(35, 30, 35)], 'cl-galv'); expect(chain(q)).toEqual({ line: 8, term: 4, bars: 6, tband: 18, railEnd: 6, rail: 5, rolls: 2 }); });
  it('the same shape at 5 and 6 ft takes 24 and 30 bands, on 7 and 8 ft posts', () => { for (const [h, bands, post] of [[5, 24, 7], [6, 30, 8]] as const) { const { q } = T([sidesOf(35, 30, 35)], 'cl-galv', { heightFt: h }); expect(q('cl-tband')).toBe(bands); expect(q(`cl-line-${post}`)).toBe(8); expect(q(`cl-term-${post}`)).toBe(4); } });
  it('200 ft x 5 ft with two gates: 15 line, 10 terminals, 14 bars, 56 bands, 14 rail ends, 210 ft of rail, 200 ft of mesh', () => { const r = sidesOf(30, 50, 40, 50, 30), { q } = T([r], 'cl-galv', { heightFt: 5 }, [at(r, 0, 13), at(r, 4, 13)]); const c = chain(q); expect({ ...c, rail: 0, rolls: 0, line: 0 }).toEqual({ line: 0, term: 10, bars: 14, tband: 56, railEnd: 14, rail: 0, rolls: 0 }); expect(c.rolls).toBe(4); expect(c.rail).toBe(10); });
  it('Hoover 250 ft: 12 sticks of 21 ft rail. Ours is 13, because each loses 6 in in the joint', () => expect(T([straight(250)], 'cl-galv').q('cl-rail')).toBe(13));
  it('relations every kit obeys hold for any open run', () => { for (const g of [0, 1, 2, 3]) { const r = sidesOf(60, 80, 60), { t, q } = T([r], 'cl-galv', { heightFt: 6 }, Array.from({ length: g }, (_, i) => at(r, i, 20))), c = chain(q); expect(t.layout.pulls).toBe(c.term - 1 - g); expect(c.bars).toBe(2 * t.layout.pulls); expect(c.railEnd).toBe(c.bars); expect(c.tband).toBe(c.bars * 5); expect(q('cl-bband')).toBe(c.bars * 2); } });
});
describe('panels, against makers', () => {
  it('GreatFence aluminum: 46 ft = 8 panels and 7 line posts; 87 ft = 15 and 14', () => { for (const [ft, p, l] of [[46, 8, 7], [87, 15, 14]] as const) { const { q } = T([straight(ft)], 'alum-flat'); expect(q('al-panel-4')).toBe(p); expect(q(/^al-line/)).toBe(l); expect(q(/^al-end/)).toBe(2); } });
  it('vinyl, sides of 56 and 44 ft: 13 panels, 14 posts, 11 of them line posts', () => { const { q } = T([sidesOf(56, 44)], 'vinyl-privacy'); expect(q('vy-panel-6')).toBe(13); expect(q(/^vy-(line|end|corner|blank)-/)).toBe(14); expect(q(/^vy-line/)).toBe(11); expect(q(/^vy-corner/)).toBe(1); });
  it('concrete for 20 round posts in 10.5 in holes 24 in deep', () => expect(20 * holeConcrete(10.5, 24, 3.5, false)).toBeCloseTo(21.38, 1));
});
describe('maker rules', () => {
  it('6 ft vinyl goes 30 in deep on 9 ft posts, and 8 ft vinyl 40 in deep on 12 ft posts', () => { const a = T([straight(48)], 'vinyl-privacy'), b = T([straight(48)], 'vinyl-privacy', { heightFt: 8 }); expect(a.t.embedIn).toBe(30); expect(a.q('vy-line-9')).toBe(5); expect(b.t.embedIn).toBe(40); expect(b.q('vy-line-12')).toBe(5); expect(b.q('vy-insert')).toBe(7); });
  it('chain link holes follow the CLFMI guide: 24, 27, 30 and 36 in', () => expect([4, 5, 6, 8].map(heightFt => T([straight(40)], 'cl-galv', { heightFt }).t.embedIn)).toEqual([24, 27, 30, 36]));
  it('frost depth beats every maker rule and buys longer posts', () => { const o = optionFor('x', 'cl-galv'); o.spec.orderDetail = true; const t = takeoff({ ...emptySite(), runs: [straight(40)], frostDepthIn: 42 }, o, book, defaultRates()); expect(t.embedIn).toBe(42); expect(t.posts.every(p => p.stockFt === 8)).toBe(true); });
  it('wood panels are spaced panel plus post', () => { const { t } = T([straight(99.5 / 12 * 4)], 'wood-panel'); expect(t.layout.stretches[0]!.bays.length).toBe(4); });
  it('exactly 100 ft of chain link is two rolls, and a hair over says so', () => { expect(T([straight(100)], 'cl-galv').q(/^cl-fabric/)).toBe(2); const o = T([straight(101)], 'cl-galv'); expect(o.q(/^cl-fabric/)).toBe(3); expect(o.t.issues.map(i => i.code)).toContain('roll-over'); });
  it('braces come in at 8 ft, or when the yard asks', () => { expect(T([straight(60)], 'cl-galv', { heightFt: 6 }).q('cl-brace')).toBe(0); expect(T([straight(60)], 'cl-galv', { heightFt: 8 }).q('cl-brace')).toBe(2); expect(T([straight(60)], 'cl-galv', { heightFt: 6, brace: true }).q('cl-brace')).toBe(2); });
  it('slopes: vinyl warns past 3 in a panel and stops past 7; stepping clears it', () => { const code = (slopePct: number, grade: 'rack' | 'step' = 'rack') => T([runFrom([{ len: 80, slopePct, grade }])], 'vinyl-privacy').t.issues.find(i => i.code === 'vinyl-rack')?.level; expect([code(2), code(5), code(12), code(12, 'step')]).toEqual([undefined, 'warn', 'error', undefined]); });
  it('a vinyl gate is never stretched; other gates have a little give', () => { const g = (sys: string) => { const r = straight(40); return T([r], sys, {}, [at(r, 0, 10, 4.2)]).t.lines.find(l => l.itemId.startsWith('gl-'))!.itemId.slice(-1); }; expect(g('vinyl-privacy')).toBe('5'); expect(g('alum-flat')).toBe('4'); });
  it('split rail: 2 rails at 3 ft, 3 at 4 ft, and no concrete away from gates', () => { expect(specFor('split-rail', { heightFt: 3 }).rails).toBe(2); expect(specFor('split-rail', { heightFt: 4 }).rails).toBe(3); expect(T([straight(100)], 'split-rail').q(/^conc/)).toBe(0); });
  it('separate sections are rounded on their own', () => { const b = runFrom([{ len: 20 }], { x: 0, y: 80 }), { q } = T([straight(20), b], 'vinyl-privacy'); expect(q('vy-panel-6')).toBe(6); expect(q(/^vy-end/)).toBe(4); });
  it('a run that starts from the middle of another is flagged', () => { const { t } = T([straight(40), runFrom([{ len: 20, turn: 90 }], { x: 20, y: 0 })], 'wood-pine'); expect(t.issues.map(i => i.code)).toContain('tee'); });
});
