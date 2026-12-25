import { describe, expect, it } from 'vitest';
import * as C from '../episodes/coffee/facts.ts';
import { episode as coffee, LAND } from '../episodes/coffee/episode.ts';
import * as T from '../episodes/trillion/facts.ts';
import { episode as trillion } from '../episodes/trillion/episode.ts';
import * as Ci from '../episodes/cinema/facts.ts';
import * as Cl from '../episodes/cloud/facts.ts';
import * as G from '../episodes/gym/facts.ts';
import * as V from '../episodes/voyager/facts.ts';
import { chunks, linesFor, scriptIssues, srt, type Episode } from '../src/studio/episode.ts';
import { follow, smooth, spring } from '../src/studio/motion.ts';

const all = Object.values(import.meta.glob<{ episode: Episode }>('../episodes/[!_]*/episode.ts', { eager: true })).map(m => m.episode);
describe('coffee: every number shown or spoken', () => {
  it('one cup', () => { expect(C.FEE).toBe(.25); expect(C.LEFT).toBe(2.64); });
  it('bills', () => { expect(C.MONTH).toBe(20560); expect(C.DAY).toBeCloseTo(685.33, 2); expect(C.CUM).toEqual([57, 221, 232, 247, 260]); });
  it('break-even falls on cup 260, not before', () => { expect(C.balance(200)).toBeCloseTo(-157.33, 2); expect(C.balance(259)).toBeCloseTo(-1.57, 2); expect(C.balance(260)).toBeCloseTo(1.07, 2); });
  it('owner', () => expect(C.WITH_OWNER).toBe(323));
  it('rounding the card fee does not change either answer', () => { const left = C.PRICE - C.GOODS - (C.PRICE * C.FEE_PCT + C.FEE_FIXED); expect(Math.ceil(C.DAY / left)).toBe(260); expect(Math.ceil((C.MONTH + C.OWNER) / C.DAYS / left)).toBe(323); });
  it('the month needs 7,788, and 260 a day sells 7,800', () => { expect(Math.ceil(C.MONTH / C.LEFT)).toBe(7788); expect(C.BREAK_EVEN * C.DAYS).toBe(7800); });
  it('the wall is full exactly at break-even', () => expect(C.COLS * C.ROWS).toBe(C.BREAK_EVEN));
  it('cups land in order', () => { for (let i = 1; i < LAND.length; i++) expect(LAND[i]).toBeGreaterThanOrEqual(LAND[i - 1] - .16); });
  it('claims in the pinned comment', () => { const f = (p: number) => Math.ceil(C.DAY / (p - C.GOODS - Math.round((p * .026 + .15) * 100) / 100)); expect(f(3.94)).toBe(246); });
});
describe('trillion: every number shown or spoken', () => {
  it('97 percent', () => { expect(T.left(80) / 1e12).toBeCloseTo(.9708, 4); expect(T.left(80)).toBe(970_780_000_000); });
  it('sizes', () => { expect(T.ft(T.B.y)).toBeCloseTo(10.87, 1); expect(T.B.y).toBeGreaterThan(T.RIM); expect(Math.floor(T.ft(T.T.y))).toBe(108); });
  it('the brick holds what it says', () => { const box = (b: { x: number; y: number; z: number }) => b.x * b.y * b.z; expect(box(T.M)).toBeCloseTo(T.volume(1e6), 6); expect(box(T.B)).toBeCloseTo(T.volume(1e9), 3); expect(box(T.T)).toBeCloseTo(T.volume(1e12), 0); });
  it('field', () => { expect(T.onPitch(1e9) * 1000).toBeCloseTo(1.58, 2); expect(T.onPitch(1e9)).toBeGreaterThan(T.PENNY.t); expect(T.onPitch(1e12)).toBeCloseTo(1.58, 2); });
  it('stacks', () => { expect(T.stack(1e9)).toBeCloseTo(1092, 0); expect(T.stack(1e9)).toBeGreaterThan(T.BURJ); expect(T.stack(1e12)).toBeGreaterThan(T.ISS); });
  it('712 BC', () => { const y = Math.floor(2026.98 - T.YEARS); expect(1 - y).toBe(T.START_BC); });
});
describe('the other films: every number shown or spoken', () => {
  it('gym', () => { expect(G.ROOM).toBe(400); expect(G.GYMS).toBe(18); expect(G.WAITING).toBe(60); expect(G.MEMBERS_ALL / G.CLUBS).toBeCloseTo(7258.6, 1); expect(G.MONTH).toBe(108_900); expect(Math.floor(G.ALONE)).toBe(272); expect(Math.round(G.DAILY * 100)).toBe(22); expect(G.LINE_MILES).toBeCloseTo(2.6, 1); });
  it('cinema, from the raw company figures', () => { expect(Ci.TICKET_CHECK).toBe(Ci.TICKET); expect(Ci.SNACKS_CHECK).toBe(Ci.SNACKS); expect(Ci.LEFT_T).toBe(6.28); expect(Ci.LEFT_S).toBe(6.13); expect(Ci.LOSS_EACH).toBe(2.88); expect(Math.round(12.09 * .519 * 100) / 100).toBe(6.27); });
  it('cloud', () => { expect(Cl.CARS).toBeGreaterThan(250); expect(Cl.LB).toBeGreaterThan(1e6); expect(Cl.CUBE / .3048).toBeCloseTo(26, 0); expect(Cl.AIR).toBeGreaterThan(2000); expect(Cl.UP[0] / .012).toBeGreaterThan(150); expect(Cl.STORM).toBe(2000); });
  it('voyager', () => { expect(V.MILES_BN).toBeCloseTo(16.1, 1); expect(V.STAR_DAYS).toBeGreaterThan(1500); });
});
describe.each(all.map(e => [e.id, e] as const))('%s', (_, e) => {
  const vs = ['main', ...e.openings.map(o => o.id)];
  it.each(vs)('script fits its slots (%s)', v => expect(scriptIssues(linesFor(e, v), e.duration)).toEqual([]));
  it.each(vs)('captions never overlap and stay inside the film (%s)', v => { const c = chunks(linesFor(e, v)); for (let i = 1; i < c.length; i++) expect(c[i].t0).toBeGreaterThanOrEqual(c[i - 1].t1 - 1e-6); expect(c.at(-1)!.t1).toBeLessThanOrEqual(e.duration + 1e-6); });
  it.each(vs)('sound cues sit inside the film (%s)', v => { for (const c of e.cues(v)) { expect(Number.isFinite(c.t)).toBe(true); expect(c.t).toBeGreaterThanOrEqual(-.5); expect(c.t).toBeLessThanOrEqual(e.duration + .5); } });
  it('beats cover the film with no gaps', () => { expect(e.beats[0].t0).toBe(0); for (let i = 1; i < e.beats.length; i++) expect(e.beats[i].t0).toBeCloseTo(e.beats[i - 1].t1); expect(e.beats.at(-1)!.t1).toBeCloseTo(e.duration); });
  it('three thumbnails of at most two short lines', () => { expect(e.thumbs.length).toBeGreaterThanOrEqual(3); for (const t of e.thumbs) { expect(t.text.length).toBeLessThanOrEqual(2); for (const x of t.text) expect(x.length).toBeLessThanOrEqual(13); } });
});
describe('timing tools', () => {
  it('ease ends are exact', () => { expect(smooth(0)).toBe(0); expect(smooth(1)).toBe(1); expect(spring(0, 1)).toBe(0); expect(spring(3, 1)).toBe(1); });
  it('a zoom aims at its target early', () => { const a = { x: 0, y: 0, z: 0, d: 100, az: 0, el: 0 }, b = { ...a, x: 10, d: 1 }; const s = follow([{ t: 0, shot: a }, { t: 0, in: 2, zoom: true, shot: b }], 1); expect(s.d).toBeCloseTo(10); expect(s.x).toBeGreaterThan(9); });
  it('SRT times', () => expect(srt([{ at: 61.5, to: 62.25, say: 'Hello.' }])).toContain('00:01:01,500 --> 00:01:02,250'));
});
