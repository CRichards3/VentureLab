import { describe, expect, it } from 'vitest';
import { bays, layoutSite, stakeOut, stepGap } from '../../src/engine/layout';
import { setSegmentLength, setTurn, segLength, turnAt } from '../../src/engine/geometry';
import { gate, runFrom, site, wood } from './helpers';
const count = (l: ReturnType<typeof layoutSite>) => { const c = { end: 0, corner: 0, line: 0, gate: 0 }; l.posts.forEach(p => c[p.type]++); return c; };

describe('bays', () => {
  it('splits evenly and never goes over the limit', () => { expect(bays(96, 8, 'even', 2)).toHaveLength(12); expect(bays(97, 8, 'even', 2)).toHaveLength(13); expect(bays(8, 8, 'even', 2)).toEqual([8]); });
  it('full panels then a short last bay', () => { expect(bays(29, 8, 'full', 2)).toEqual([8, 8, 8, 5]); });
  it('shares a sliver between the last two bays', () => { expect(bays(25, 8, 'full', 2)).toEqual([8, 8, 4.5, 4.5]); });
  it('exact multiples have no short bay', () => { expect(bays(32, 8, 'full', 2)).toEqual([8, 8, 8, 8]); });
  it('nothing for nothing', () => { expect(bays(0, 8, 'even', 2)).toEqual([]); });
});
describe('posts', () => {
  it('96 ft straight at 8 ft: 13 posts', () => { const l = layoutSite(site([runFrom([{ len: 96 }])]), wood()); expect(count(l)).toEqual({ end: 2, corner: 0, line: 11, gate: 0 }); expect(l.pulls).toBe(1); });
  it('an L shares one corner post', () => { const l = layoutSite(site([runFrom([{ len: 40 }, { len: 24, turn: 90 }])]), wood()); expect(count(l)).toEqual({ end: 2, corner: 1, line: 6, gate: 0 }); expect(l.pulls).toBe(2); });
  it('a joint with no turn keeps a line post and one pull', () => { const l = layoutSite(site([runFrom([{ len: 40 }, { len: 24 }])]), wood()); expect(count(l)).toEqual({ end: 2, corner: 0, line: 7, gate: 0 }); expect(l.pulls).toBe(1); });
  it('a gentle 5 degree bend is not a corner, 30 degrees is', () => { const at = (t: number) => count(layoutSite(site([runFrom([{ len: 16 }, { len: 16, turn: t }])]), wood())).corner; expect(at(5)).toBe(0); expect(at(30)).toBe(1); expect(at(-90)).toBe(1); });
  it('a closed yard has four corners, no ends, no doubled post', () => { const r = { ...runFrom([{ len: 40 }, { len: 24, turn: 90 }, { len: 40, turn: 90 }]) }; r.closed = true; r.segments = [...r.segments, { id: 'close', slopePct: 0, grade: 'rack', tearOut: 'none' }]; const l = layoutSite(site([r]), wood()); expect(count(l)).toEqual({ end: 0, corner: 4, line: 12, gate: 0 }); expect(l.fenceFt).toBeCloseTo(128); expect(new Set(l.posts.map(p => `${p.x.toFixed(3)},${p.y.toFixed(3)}`)).size).toBe(16); });
  it('two separate runs do not share anything', () => { const l = layoutSite(site([runFrom([{ len: 16 }]), runFrom([{ len: 16 }], { x: 0, y: 50 })]), wood()); expect(count(l).end).toBe(4); expect(l.pulls).toBe(2); });
});
describe('gates', () => {
  const r = runFrom([{ len: 40 }]), s = r.segments[0]!.id, gw = 5.5 / 12;
  it('mid-line gate: two gate posts, opening kept clear', () => { const l = layoutSite(site([r], [gate(s, 12, 4)]), wood()); expect(count(l).gate).toBe(2); const g = l.gates[0]!; expect(g.to - g.from).toBeCloseTo(4 + gw); expect(l.fenceFt + g.to - g.from).toBeCloseTo(40); expect(l.pulls).toBe(2); });
  it('gate at the end turns the end post into a gate post', () => { const l = layoutSite(site([r], [gate(s, 0, 4)]), wood()); const c = count(l); expect(c.gate).toBe(2); expect(c.end).toBe(1); expect(l.stretches).toHaveLength(1); });
  it('gate at a corner reuses the corner post', () => { const L = runFrom([{ len: 24 }, { len: 24, turn: 90 }]); const l = layoutSite(site([L], [gate(L.segments[1]!.id, 0, 4)]), wood()); const c = count(l); expect(c.corner).toBe(0); expect(c.gate).toBe(2); expect(l.posts.filter(p => p.atCorner)).toHaveLength(1); });
  it('slides off a sliver at the far end', () => { const l = layoutSite(site([r], [gate(s, 40 - 4 - gw - 0.2, 4)]), wood()); expect(l.gates[0]!.to).toBeCloseTo(40); expect(l.gates[0]!.opening).toBeCloseTo(4); });
  it('pulls a gate back when the offset runs past the end', () => { const l = layoutSite(site([r], [gate(s, 200, 4)]), wood()); expect(l.issues).toEqual([]); expect(l.gates[0]!.to).toBeCloseTo(40); });
  it('neighboring gates share a post', () => { const l = layoutSite(site([r], [gate(s, 8, 4, 'walk', 'a'), gate(s, 8 + 4 + gw + 0.1, 10, 'double', 'b')]), wood()); expect(count(l).gate).toBe(3); expect(l.gates[1]!.leafWidth).toBe(5); });
  it('overlapping and oversized gates are errors, not silent', () => { expect(layoutSite(site([r], [gate(s, 8, 4, 'walk', 'a'), gate(s, 10, 4, 'walk', 'b')]), wood()).issues.map(i => i.code)).toContain('gate-overlap'); expect(layoutSite(site([r], [gate(s, 0, 50)]), wood()).issues.map(i => i.code)).toContain('gate-too-wide'); expect(layoutSite(site([r], [gate('gone', 0, 4)]), wood()).issues.map(i => i.code)).toContain('gate-orphan'); });
  it('a gate that fills the whole side leaves no fence there and says the opening changed', () => { const q = runFrom([{ len: 10.2 }]); const l = layoutSite(site([q], [gate(q.segments[0]!.id, 0, 10, 'double')]), wood()); expect(l.stretches).toHaveLength(0); expect(l.posts).toHaveLength(2); expect(l.issues[0]!.code).toBe('gate-resized'); });
});
describe('slope', () => {
  it('racked fence is laid out along the ground, stepped fence on the level', () => {
    const mk = (grade: 'rack' | 'step', basis: 'ground' | 'level') => layoutSite(site([runFrom([{ len: 100, slopePct: 75, grade }])], [], { lengthBasis: basis }), wood()).stretches[0]!;
    expect(mk('rack', 'ground').bays.reduce((a, b) => a + b, 0)).toBeCloseTo(100); expect(mk('step', 'ground').bays.reduce((a, b) => a + b, 0)).toBeCloseTo(80);
    expect(mk('rack', 'level').bays.reduce((a, b) => a + b, 0)).toBeCloseTo(125); expect(mk('step', 'level').bays.reduce((a, b) => a + b, 0)).toBeCloseTo(100);
  });
  it('stepped posts are taller by the drop in one bay', () => { const l = layoutSite(site([runFrom([{ len: 80, slopePct: 12.5, grade: 'step' }])], [], { lengthBasis: 'level' }), wood()); expect(l.posts.every(p => Math.abs(p.stepUp - 1) < 1e-9)).toBe(true); });
});
describe('stake-out', () => {
  it('lists every post on a side in tape order, gate posts included', () => { const r = runFrom([{ len: 40 }, { len: 24, turn: 90 }]), l = layoutSite(site([r], [gate(r.segments[0]!.id, 16, 4)]), wood()); const m = stakeOut(l, r.segments[0]!.id); expect(m.map(x => x.post.type)).toEqual(['end', 'line', 'gate', 'gate', 'line', 'line', 'corner']); expect(m[0]!.at).toBe(0); expect(m.at(-1)!.at).toBeCloseTo(40); expect(m.map(x => x.at)).toEqual([...m.map(x => x.at)].sort((a, b) => a - b)); expect(stakeOut(l, r.segments[1]!.id)[0]!.post.type).toBe('corner'); });
  it('step gap is one bay of drop', () => { expect(stepGap(layoutSite(site([runFrom([{ len: 80, slopePct: 12.5, grade: 'step' }])], [], { lengthBasis: 'level' }), wood()))).toBeCloseTo(1); expect(stepGap(layoutSite(site([runFrom([{ len: 80, slopePct: 12.5 }])]), wood()))).toBe(0); });
});
describe('editing by numbers', () => {
  const r = runFrom([{ len: 40 }, { len: 24, turn: 90 }, { len: 30, turn: -45 }]);
  it('changing a length keeps the other lengths and turns', () => { const q = setSegmentLength(r, 0, 55.25); expect(segLength(q, 0)).toBeCloseTo(55.25); expect(segLength(q, 1)).toBeCloseTo(24); expect(segLength(q, 2)).toBeCloseTo(30); expect(turnAt(q, 1)).toBeCloseTo(90); expect(turnAt(q, 2)).toBeCloseTo(-45); });
  it('changing a turn keeps every length', () => { const q = setTurn(r, 1, 60); expect(turnAt(q, 1)).toBeCloseTo(60); expect(segLength(q, 1)).toBeCloseTo(24); expect(turnAt(q, 2)).toBeCloseTo(-45); });
});
