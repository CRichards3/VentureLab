import { describe, expect, it } from 'vitest';
import { DEFAULT_GUIDANCE, DEFAULT_PREFS, DEFAULT_SITE, DEFAULT_SPECS, makeItem, newProject } from '../src/engine/defaults';
import { chairLayout, clipConvex, doorPoint, ellipsePoly, footprint, gap, houseToYard, inPoly, overlapDepth, polyArea, rayHit, rectPoly, yardToHouse } from '../src/engine/geometry';
import { edgingLengths, netAreas } from '../src/engine/surfaces';
import { cubicYards, itemQuantities, takeoff, tags } from '../src/engine/quantities';
import { budgetState, costOf, savings } from '../src/engine/costs';
import { runChecks } from '../src/engine/checks';
import { clearanceField, routeTo } from '../src/engine/route';
import { generateLayouts } from '../src/engine/generate';
import { levelBid, scopeLines, verdict } from '../src/engine/bids';
import { fromJson, toJson } from '../src/engine/serialize';
import { clear, ftIn, moneyRound, parseFeet } from '../src/engine/format';
import type { Item, Preferences, Side, Site } from '../src/engine/types';

const site = (over: Partial<Site> = {}): Site => ({ ...structuredClone(DEFAULT_SITE), ...over });
const ctx = (s = site()) => ({ ...newProject(), site: s });
const level = (r: ReturnType<typeof runChecks>, id: string) => r.checks.find((c) => c.id === id);

describe('geometry', () => {
  it('ellipse stand-in has the exact ellipse area', () => expect(polyArea(ellipsePoly(5, 5, 10, 6))).toBeCloseTo(Math.PI * 15, 6));
  it('measures the gap between rectangles, including rotated ones', () => {
    expect(gap(rectPoly(0, 0, 4, 4), rectPoly(10, 0, 4, 4)).d).toBeCloseTo(6);
    expect(gap(rectPoly(0, 0, 2, 2, 45), rectPoly(5, 0, 2, 2)).d).toBeCloseTo(4 - Math.SQRT2);
  });
  it('touching is not overlapping', () => {
    expect(overlapDepth(rectPoly(0, 0, 4, 4), rectPoly(4, 0, 4, 4))).toBe(0);
    expect(overlapDepth(rectPoly(0, 0, 4, 4), rectPoly(3, 0, 4, 4))).toBeCloseTo(1);
  });
  it('casts rays to the first edge', () => expect(rayHit({ x: 0, y: 0 }, 1, 0, [rectPoly(10, 0, 2, 2), rectPoly(6, 0, 2, 2)])).toBeCloseTo(5));
  it('clips to a convex window whichever way it winds', () => {
    const w = rectPoly(0, 0, 4, 4);
    expect(polyArea(clipConvex(rectPoly(2, 0, 4, 4), w))).toBeCloseTo(8);
    expect(polyArea(clipConvex(rectPoly(2, 0, 4, 4), [...w].reverse()))).toBeCloseTo(8);
  });
  it('house frame round-trips on all four sides', () => {
    for (const side of ['top', 'bottom', 'left', 'right'] as Side[]) {
      const s = site(); s.house.side = side;
      const p = yardToHouse(s, houseToYard(s, 7, 11));
      expect(p.u).toBeCloseTo(7); expect(p.v).toBeCloseTo(11);
    }
  });
  it('seats the right number of chairs', () => {
    for (const n of [2, 4, 6, 8]) expect(chairLayout(makeItem('dining', 0, 0, { seats: n }))).toHaveLength(n);
  });
});

describe('format', () => {
  it('feet and inches', () => { expect(ftIn(14.5)).toBe(`14'-6"`); expect(ftIn(11.999)).toBe(`12'-0"`); expect(clear(2.5)).toBe('30"'); });
  it('parses what people type', () => {
    expect(parseFeet(`14'6"`)).toBeCloseTo(14.5); expect(parseFeet('14.25')).toBe(14.25); expect(parseFeet(`14' 6`)).toBeCloseTo(14.5);
    expect(parseFeet('30"')).toBeCloseTo(2.5); expect(parseFeet('12 ft')).toBe(12); expect(parseFeet('12-6')).toBeCloseTo(12.5); expect(parseFeet('wide')).toBeNull();
  });
  it('rounds money for planning', () => expect(moneyRound(12_345)).toBe('$12,350'));
});

describe('areas and quantities', () => {
  it('a plain patio is width times depth', () => {
    const p = makeItem('patio', 20, 12, { w: 16, h: 14 });
    expect(netAreas([p], site()).get(p.id)).toBeCloseTo(224, 6);
  });
  it('does not count a path twice where it runs under a patio', () => {
    const p = makeItem('patio', 20, 10, { w: 10, h: 10 }), w = makeItem('path', 26, 10, { w: 12, h: 4 }); // x 20..32, patio to 25
    const a = netAreas([w, p], site());
    expect(a.get(p.id)).toBeCloseTo(100, 6); expect(a.get(w.id)).toBeCloseTo(28, 6);
  });
  it('rotated and round surfaces are accurate to a tenth of a square foot', () => {
    const r = makeItem('patio', 25, 19, { w: 12, h: 8, rot: 33 }), c = makeItem('patio', 25, 19, { w: 14, h: 14, shape: 'ellipse' });
    expect(Math.abs(netAreas([r], site()).get(r.id)! - 96)).toBeLessThan(0.1);
    expect(Math.abs(netAreas([c], site()).get(c.id)! - Math.PI * 49)).toBeLessThan(0.1);
  });
  it('ignores area outside the yard or under the house', () => {
    const p = makeItem('patio', 50, 20, { w: 10, h: 10 });
    expect(netAreas([p], site()).get(p.id)).toBeCloseTo(50, 6);
    const s = site(); s.house.projection = 5;
    const q = makeItem('patio', 20, 5, { w: 10, h: 10 });
    expect(netAreas([q], s).get(q.id)).toBeCloseTo(50, 6);
  });
  it('edging skips the house wall and shared edges', () => {
    const s = site();
    const p = makeItem('patio', 20, 6, { w: 16, h: 12 });
    expect(edgingLengths([p], s).get(p.id)).toBeCloseTo(12 + 16 + 12, 1);
    const w = makeItem('path', 33, 6, { w: 10, h: 4 });
    const e = edgingLengths([p, w], s);
    expect(e.get(p.id)).toBeCloseTo(36, 0); expect(e.get(w.id)).toBeCloseTo(24, 0);
  });
  it('300 sq ft at 4 in. is 3.7 cu yd', () => expect(cubicYards(300, 4)).toBeCloseTo(3.704, 2));
  it('take-off uses the configured depths, waste and compaction', () => {
    const p = makeItem('patio', 20, 7.5, { w: 20, h: 15 });
    const t = Object.fromEntries(takeoff([p], site(), DEFAULT_SPECS).map((r) => [r.label, r.qty]));
    expect(t['Concrete pavers to order']).toBeCloseTo(330);
    expect(t['Base gravel, delivered loose']).toBeCloseTo(3.7037 * 1.25, 2);
    expect(t['Bedding sand']).toBeCloseTo(cubicYards(300, 1) * 1.1, 3);
    expect(t['Excavation, in ground']).toBeCloseTo(cubicYards(300, 7.375), 3);
  });
  it('existing features are never quantified or priced', () => {
    const p = makeItem('patio', 20, 7.5, { w: 20, h: 15, existing: true });
    expect(takeoff([p], site(), DEFAULT_SPECS)).toHaveLength(0);
    expect(costOf([p], ctx()).total.likely).toBe(0);
  });
  it('tags are stable and unique', () => {
    const items = [makeItem('path', 1, 1), makeItem('patio', 1, 1), makeItem('patio', 1, 1), makeItem('firepit', 1, 1)];
    expect(items.map((i) => tags(items).get(i.id))).toEqual(['W1', 'P1', 'P2', 'F1']);
    expect(itemQuantities(items, site()).map((q) => q.tag)).toEqual(['P1', 'P2', 'W1', 'F1']);
  });
});

describe('costs', () => {
  const p = makeItem('patio', 20, 7.5, { w: 20, h: 10 });
  it('multiplies area by rate and adds contingency', () => {
    const c = costOf([p], ctx());
    expect(c.subtotal).toEqual({ low: 2000, likely: 3400, high: 5000 });
    expect(c.total.likely).toBeCloseTo(3740);
  });
  it('uses edited unit costs and allowances', () => {
    const c = costOf([p], { ...ctx(), costs: { 'surface.pavers': { low: 1, likely: 2, high: 3 } }, allowances: [{ id: 'x', label: 'Drain', low: 100, likely: 200, high: 300 }], contingencyPct: 0 });
    expect(c.total).toEqual({ low: 300, likely: 600, high: 900 });
  });
  it('furniture can be left out', () => {
    const d = makeItem('dining', 20, 20, { seats: 6 });
    expect(costOf([d], ctx()).total.likely).toBeCloseTo(6 * 275 * 1.1);
    expect(costOf([d], { ...ctx(), includeFurniture: false }).total.likely).toBe(0);
  });
  it('names the budget position', () => {
    const r = { low: 10, likely: 20, high: 30 };
    expect([35, 25, 15, 5].map((b) => budgetState(r, b).state)).toEqual(['comfortable', 'likely', 'stretch', 'over']);
  });
  it('offers the cheapest surface swap, priced through the full estimate', () => {
    const s = savings([p], ctx());
    expect(s[0]).toMatchObject({ from: 'pavers', to: 'concrete' });
    expect(s[0].saves).toBeCloseTo((17 - 8) * 200 * 1.1);
  });
});

describe('fit checks', () => {
  const g = DEFAULT_GUIDANCE;
  it('flags things over the yard line and things in the house', () => {
    const r = runChecks([makeItem('patio', 49, 20, { id: 'a', w: 10, h: 10 }), makeItem('patio', 20, 3, { id: 'b', w: 10, h: 10 })], site(), g);
    expect(level(r, 'bounds-a')).toMatchObject({ level: 'stop' }); expect(level(r, 'bounds-a')!.measured).toBeCloseTo(4, 1);
    expect(level(r, 'house-b')).toMatchObject({ level: 'stop' });
  });
  it('flags overlapping solids but not furniture on paving', () => {
    const items = [makeItem('patio', 20, 12, { id: 'p', w: 20, h: 20 }), makeItem('firepit', 20, 12, { id: 'f' }), makeItem('seating', 21, 12, { id: 's' })];
    const r = runChecks(items, site(), g);
    expect(level(r, 'overlap-f-s')?.level).toBe('stop'); expect(r.checks.some((c) => c.id.startsWith('overlap-p'))).toBe(false);
  });
  it('measures chair pull-out from the table edge', () => {
    const d = makeItem('dining', 20, 4, { id: 'd', w: 6, h: 3, seats: 6 }); // table edge at y=2.5, house wall at 0
    const c = level(runChecks([d], site(), g), 'chairs-d')!;
    expect(c.level).toBe('warn'); expect(c.measured).toBeCloseTo(2.5);
    expect(level(runChecks([{ ...d, y: 4.5 }], site(), g), 'chairs-d')!.level).toBe('ok');
  });
  it('checks chair clearance against the configurable number', () => {
    const d = makeItem('dining', 20, 4, { id: 'd', w: 6, h: 3, seats: 6 });
    expect(level(runChecks([d], site(), { ...g, chairPull: 2.5 }), 'chairs-d')!.level).toBe('ok');
  });
  it('warns when chairs roll off the patio', () => {
    const items = [makeItem('patio', 20, 15, { w: 10, h: 8 }), makeItem('dining', 20, 15, { id: 'd', w: 6, h: 3, seats: 6 })];
    expect(level(runChecks(items, site(), g), 'edge-d')!.measured).toBeGreaterThan(0.9);
  });
  it('fire distance is measured from the pit edge to the wall, by fuel', () => {
    const f = makeItem('firepit', 20, 13, { id: 'f', w: 3, h: 3, fire: 'gas' });
    const a = level(runChecks([f], site(), g), 'fire-house-f')!;
    expect(a.level).toBe('ok'); expect(a.measured).toBeCloseTo(11.5, 1);
    const b = level(runChecks([{ ...f, fire: 'wood' }], site(), g), 'fire-house-f')!;
    expect(b).toMatchObject({ level: 'warn', required: 25 }); expect(b.source).toMatch(/local code/i);
  });
  it('only measures to fences that exist, and stops fire under a canopy', () => {
    const s = site({ fences: { top: false, right: false, bottom: false, left: false } });
    const f = makeItem('firepit', 45, 30, { id: 'f' });
    expect(level(runChecks([f], s, g), 'fire-fence-f')).toBeUndefined();
    expect(level(runChecks([f], site(), g), 'fire-fence-f')!.level).toBe('warn');
    expect(level(runChecks([f, makeItem('tree', 44, 29)], s, g), 'fire-over-f')!.level).toBe('stop');
  });
  it('small-gate access warning', () => {
    const s = site(); s.facts.gateWidthIn = 36;
    expect(level(runChecks([], s, g), 'access')).toBeTruthy(); s.facts.gateWidthIn = 60;
    expect(level(runChecks([], s, g), 'access')).toBeUndefined();
  });
});

describe('walking routes', () => {
  const s = site({ width: 30, depth: 30, house: { side: 'top', start: 0, length: 30, projection: 0, door: 15 } });
  const wall = (gapW: number): Item[] => [makeItem('bed', (15 - gapW / 2) / 2, 12, { w: 15 - gapW / 2, h: 2 }), makeItem('bed', 30 - (15 - gapW / 2) / 2, 12, { w: 15 - gapW / 2, h: 2 })];
  const goal = rectPoly(15, 24, 2, 2);
  it('measures the narrowest point between two beds', () => {
    for (const w of [2, 2.5, 3, 3.4]) {
      const r = routeTo(clearanceField(wall(w), s), goal, 3)!;
      expect(r.width).toBeCloseTo(w, 1);
    }
  });
  it('a 36 in. gap passes, a 30 in. gap warns, no gap stops', () => {
    const t = makeItem('firepit', 15, 24, { id: 'f' });
    const lv = (w: number) => level(runChecks([...wall(w), t], s, DEFAULT_GUIDANCE), 'walk-f')!.level;
    expect(lv(3)).toBe('ok'); expect(lv(2.5)).toBe('warn'); expect(lv(0)).toBe('stop');
  });
  it('prefers a wide detour to a tight short cut', () => {
    const items = [makeItem('bed', 7, 12, { w: 14, h: 2 }), makeItem('bed', 20, 12, { w: 8, h: 2 })]; // 2 ft gap at 14..16, 6 ft gap at 24..30
    expect(routeTo(clearanceField(items, s), goal, 3)!.width).toBeGreaterThanOrEqual(3);
  });
  it('starts at the door on every side', () => {
    for (const side of ['top', 'bottom', 'left', 'right'] as Side[]) {
      const q = site({ width: 30, depth: 30, house: { side, start: 0, length: 30, projection: 3, door: 15 } });
      const r = routeTo(clearanceField([], q), rectPoly(15, 15, 2, 2), 3)!, d = doorPoint(q, 1.5);
      expect(Math.hypot(r.path[0].x - d.x, r.path[0].y - d.y)).toBeLessThan(0.2);
    }
  });
});

describe('starting layouts', () => {
  const run = (s: Site, p: Partial<Preferences> = {}, ex: Item[] = []) => generateLayouts(ctx(s), { ...DEFAULT_PREFS, ...p }, ex);
  it('same inputs, same drawings', () => expect(JSON.stringify(run(site()))).toBe(JSON.stringify(run(site()))));
  it('three layouts for the default yard, all with no failed check', () => {
    const ls = run(site());
    expect(ls).toHaveLength(3);
    for (const l of ls) {
      const r = runChecks(l.items, site(), DEFAULT_GUIDANCE);
      expect(r.checks.filter((c) => c.level !== 'ok').map((c) => `${l.name}: ${c.title} / ${c.detail}`)).toEqual([]);
      expect(l.items.some((i) => i.kind === 'firepit')).toBe(true);
    }
  });
  it('never draws something that fails, across 240 yards', () => {
    const bad: string[] = [];
    let made = 0;
    for (const side of ['top', 'bottom', 'left', 'right'] as Side[]) for (const [w, d] of [[24, 20], [36, 30], [50, 38], [70, 60], [90, 45]]) for (const fire of ['gas', 'portable', 'wood', 'none'] as const) for (const planting of ['light', 'medium', 'full'] as const) {
      const L = side === 'top' || side === 'bottom' ? w : d;
      const s = site({ width: w, depth: d, house: { side, start: 2, length: L - 4, projection: 0, door: (L - 4) * 0.35 } });
      for (const l of run(s, { fire, planting, budget: 60000 })) {
        made++;
        for (const c of runChecks(l.items, s, DEFAULT_GUIDANCE).checks) if (c.level !== 'ok') bad.push(`${side} ${w}x${d} ${fire} ${planting} ${l.name}: ${c.title} | ${c.detail}`);
      }
    }
    expect(made).toBe(720);
    expect(bad).toEqual([]);
  }, 120_000);
  it('stands every chair on paving when there is no fire', () => {
    for (const l of run(site(), { fire: 'none', loungeSeats: 6 })) expect(runChecks(l.items, site(), DEFAULT_GUIDANCE).checks.filter((c) => c.id.startsWith('edge-'))).toEqual([]);
  });
  it('leaves the fire out, and says why, when no legal-looking spot exists', () => {
    for (const l of run(site(), { fire: 'wood' })) {
      expect(l.items.some((i) => i.kind === 'firepit')).toBe(false);
      expect(l.notes.join(' ')).toMatch(/25 ft from the house.*gas fire pit would fit/);
    }
  });
  it('spends less when the budget is smaller', () => {
    const t = (b: number) => costOf(run(site(), { budget: b })[0].items, ctx()).total.likely;
    expect(t(8000)).toBeLessThan(t(60000));
    expect(run(site(), { budget: 1000 })[0].notes.join(' ')).toMatch(/over budget/);
  });
  it('keeps existing trees and plans around them', () => {
    const tree = makeItem('tree', 30, 24, { id: 'oak', w: 16, h: 16, existing: true });
    for (const l of run(site({ width: 70, depth: 60 }), {}, [tree])) {
      expect(l.items.find((i) => i.id === 'oak')).toBeTruthy();
      const pit = l.items.find((i) => i.kind === 'firepit');
      if (pit) expect(gap(footprint(pit), footprint(tree)).d).toBeGreaterThanOrEqual(9.99);
    }
  });
});

describe('bids', () => {
  const scope = scopeLines(costOf([makeItem('patio', 20, 10, { w: 20, h: 10 }), makeItem('tree', 40, 30), makeItem('dining', 20, 10)], ctx()).lines);
  it('scope holds general work and contractor work, not furniture', () => expect(scope.map((s) => s.key)).toEqual(['G1', 'G2', 'G3', 'P1', 'T1']));
  it('levels a bid that skipped a line, and spots the flip', () => {
    const a = levelBid({ id: 'a', name: 'A', prices: { G1: 0, G2: 0, G3: 0, P1: 3000 }, extras: 0, answers: {} }, scope);
    const b = levelBid({ id: 'b', name: 'B', prices: { G1: 0, G2: 0, G3: 0, P1: 3000, T1: 500 }, extras: 0, answers: {} }, scope);
    expect(a.quoted).toBe(3000); expect(a.levelled).toBe(3600); expect(a.missing.map((m) => m.key)).toEqual(['T1']);
    expect(verdict([a, b])).toMatchObject({ flips: true });
  });
  it('a zero is a quote, a blank is not; out-of-range prices are noted', () => {
    const r = levelBid({ id: 'a', name: 'A', prices: { G1: 0, P1: 9000 }, extras: 0, answers: {} }, scope);
    expect(r.missing.map((m) => m.key)).toEqual(['G2', 'G3', 'T1']);
    expect(r.outliers).toMatchObject([{ price: 9000, dir: 'above' }]);
  });
});

describe('save files', () => {
  it('round-trips', () => {
    const p = newProject('Test'); p.alternatives[0].items = [makeItem('patio', 10, 10), makeItem('firepit', 20, 20, { fire: 'wood' })];
    expect(fromJson(toJson(p))).toEqual(p);
  });
  it('explains bad files', () => {
    expect(() => fromJson('not json')).toThrow(/not readable/); expect(() => fromJson('{}')).toThrow(/does not contain/);
    expect(() => fromJson('{"version":9,"site":{},"alternatives":[{}]}')).toThrow(/newer/);
  });
  it('repairs odd values and drops unknown items', () => {
    const p = JSON.parse(toJson(newProject()));
    p.site.width = 'wide'; p.site.depth = 1e9;
    p.alternatives[0].items = [{ kind: 'rocket' }, { kind: 'patio', w: -5, material: 'gold' }, null];
    const q = fromJson(JSON.stringify(p));
    expect(q.site.width).toBe(50); expect(q.site.depth).toBe(300);
    expect(q.alternatives[0].items).toHaveLength(1); expect(q.alternatives[0].items[0]).toMatchObject({ w: 0.5, material: 'pavers' });
  });
});

it('points on an edge count as inside', () => expect(inPoly({ x: 2, y: 0 }, rectPoly(0, 0, 4, 4))).toBe(true));
