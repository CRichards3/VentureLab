import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { layoutSite } from '../../src/engine/layout';
import { priceOption, splitDeposit } from '../../src/engine/pricing';
import { buildProposal, draftEmail, draftText } from '../../src/engine/proposal';
import { sticksFor } from '../../src/engine/takeoff';
import { SYSTEMS, optionFor, specFor } from '../../src/engine/systems';
import { money } from '../../src/engine/units';
import { job, runFrom, site } from './helpers';
import type { Gate } from '../../src/engine/types';

const side = fc.record({ len: fc.double({ min: 1, max: 220, noNaN: true }), turn: fc.integer({ min: -150, max: 150 }), slopePct: fc.integer({ min: 0, max: 40 }), grade: fc.constantFrom('rack' as const, 'step' as const), tearOut: fc.constantFrom('none' as const, 'wood' as const, 'chainlink' as const) });
const siteArb = fc.record({ sides: fc.array(side, { minLength: 1, maxLength: 6 }), gates: fc.array(fc.record({ seg: fc.nat(5), off: fc.double({ min: 0, max: 200, noNaN: true }), opening: fc.double({ min: 2.5, max: 16, noNaN: true }), kind: fc.constantFrom('walk' as const, 'double' as const) }), { maxLength: 3 }), basis: fc.constantFrom('ground' as const, 'level' as const), frost: fc.constantFrom(0, 30, 42), closed: fc.boolean() })
  .map(a => {
    const run = runFrom(a.sides); if (a.closed && a.sides.length >= 2) { run.closed = true; run.segments.push({ id: 'closing', slopePct: 0, grade: 'rack', tearOut: 'none' }); }
    const gates: Gate[] = a.gates.map((g, i) => ({ id: 'g' + i, segmentId: run.segments[g.seg % run.segments.length]!.id, offset: g.off, opening: g.opening, kind: g.kind }));
    return site([run], gates, { lengthBasis: a.basis, frostDepthIn: a.frost });
  });
const sysArb = fc.constantFrom(...SYSTEMS.map(s => s.id));
const spacing = fc.constantFrom(5, 6, 8, 10);
const mode = fc.constantFrom('even' as const, 'full' as const);
const RUNS = { numRuns: 600 };

describe('properties that must hold for any yard', () => {
  it('no bay is ever longer than the maximum, and none is zero', () => fc.assert(fc.property(siteArb, sysArb, spacing, mode, (s, sys, maxSpacingFt, layoutMode) => {
    layoutSite(s, specFor(sys, { maxSpacingFt, layoutMode })).stretches.forEach(t => t.bays.forEach(b => { expect(b).toBeLessThanOrEqual(maxSpacingFt + 1e-6); expect(b).toBeGreaterThan(0); }));
  }), RUNS));
  it('bays add back up to the stretch, and stretches + gates to the side', () => fc.assert(fc.property(siteArb, sysArb, (s, sys) => {
    const l = layoutSite(s, specFor(sys)); l.stretches.forEach(t => expect(t.bays.reduce((a, b) => a + b, 0)).toBeCloseTo(t.bayBasis === 'level' ? t.level : t.ground, 6));
    const used = l.stretches.reduce((a, t) => a + t.measured, 0) + l.gates.reduce((a, g) => a + g.to - g.from, 0);
    if (!l.issues.some(i => i.code === 'zero-side')) expect(used).toBeCloseTo(l.drawnFt, 5);
  }), RUNS));
  it('posts = bays + gates + 1 per open run (or +0 when closed), wherever the gates are', () => fc.assert(fc.property(siteArb, sysArb, spacing, (s, sys, maxSpacingFt) => {
    const l = layoutSite(s, specFor(sys, { maxSpacingFt })); if (l.issues.some(i => i.code === 'zero-side')) return;
    const spans = l.stretches.reduce((a, t) => a + t.bays.length, 0) + l.gates.length;
    expect(l.posts.length).toBe(spans + (s.runs[0]!.closed ? 0 : 1));
  }), RUNS));
  it('every gate has a gate post on both sides and keeps its opening', () => fc.assert(fc.property(siteArb, sysArb, (s, sys) => {
    const sp = specFor(sys), l = layoutSite(s, sp); l.gates.forEach(g => { expect(l.posts[g.startPost]!.type).toBe('gate'); expect(l.posts[g.endPost]!.type).toBe('gate'); expect(g.startPost).not.toBe(g.endPost); expect(g.to - g.from).toBeCloseTo(g.opening + sp.gatePostWidthIn / 12, 6); });
    expect(l.gates.length + l.issues.filter(i => i.level === 'error' && i.gateId).length).toBe(s.gates.length); // nothing dropped silently
  }), RUNS));
  it('money reconciles to the cent for every system', () => fc.assert(fc.property(siteArb, sysArb, fc.integer({ min: 0, max: 60 }), fc.constantFrom('margin' as const, 'markup' as const), fc.integer({ min: 0, max: 40 }), (s, sys, pct, m, oh) => {
    const j = job({ site: s, options: [optionFor('Good', sys)] }); Object.assign(j.rates, { profitPct: pct, profitMode: m, overheadPct: oh, customerTaxPct: 6.25 });
    const p = priceOption(j, j.options[0]!); const lines = p.takeoff.lines.reduce((a, l) => a + l.cents, 0);
    expect(lines + p.materialsTax + p.extras + p.overhead + p.profit).toBe(p.price); expect(p.price + p.tax).toBe(p.total);
    [p.price, p.tax, p.total, p.cost].forEach(v => expect(Number.isInteger(v)).toBe(true)); expect(p.price).toBeGreaterThanOrEqual(p.cost);
    p.takeoff.lines.forEach(l => { expect(l.cents).toBe(Math.round(l.qty * l.unitCents)); if (!['hr', 'ft'].includes(l.unit)) expect(Number.isInteger(l.qty)).toBe(true); });
  }), RUNS));
  it('stock always covers the pieces cut from it', () => fc.assert(fc.property(fc.array(fc.double({ min: 0.5, max: 8, noNaN: true }), { maxLength: 40 }), fc.constantFrom(8, 16), (ps, stock) => { const n = sticksFor(ps, stock), sum = ps.reduce((a, b) => a + b, 0); expect(n * stock).toBeGreaterThanOrEqual(sum - 1e-6); expect(n).toBeLessThanOrEqual(ps.length); }), RUNS));
  it('deposit steps reconcile', () => fc.assert(fc.property(fc.integer({ min: 1, max: 9e6 }), fc.integer({ min: 0, max: 50 }), fc.integer({ min: 0, max: 50 }), (t, a, b) => { expect(splitDeposit(t, [a, b, 100 - a - b]).reduce((x, y) => x + y)).toBe(t); }), RUNS));
  it('the customer view never carries a cost, a rate or a margin', () => fc.assert(fc.property(siteArb, sysArb, fc.integer({ min: 11, max: 59 }), (s, sys, pct) => {
    const j = job({ site: s, options: [optionFor('Good', sys)] }); j.rates.profitPct = pct; j.customer.notes = 'PRIVATE-NOTE'; j.extras = [{ id: 'e', label: 'SECRET-EXTRA', qty: 1, unitCents: 12345 }];
    const v = buildProposal(j), text = JSON.stringify(v) + draftEmail(v).body + draftText(v), p = priceOption(j, j.options[0]!);
    expect(text).not.toMatch(/margin|markup|overhead|unitCents|PRIVATE-NOTE|SECRET-EXTRA|"cost|laborCents|profit/i);
    if (p.cost !== p.price) for (const k of [p.cost, p.direct, p.materials, p.overhead, p.profit]) if (k > 10000 && ![v.options[0]!.totalCents, ...v.deposit.flatMap(d => d.amounts)].includes(k)) { expect(text).not.toContain(money(k)); expect(text).not.toContain(`:${k},`); }
  }), RUNS));
});
