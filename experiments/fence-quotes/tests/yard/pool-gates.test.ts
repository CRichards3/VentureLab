import { describe, expect, it } from 'vitest';
import { takeoff } from '../../src/engine/takeoff';
import { defaultBook, defaultRates } from '../../src/engine/book';
import { optionFor, SYSTEMS, YARD_SYSTEMS } from '../../src/engine/systems';
import { estimate, findItem, leadLines, styleOf } from '../../src/yard/estimate';
import { bomCsv, parseCsv } from '../../src/yard/csv';
import { demoSuppliers, freshDesign } from '../../src/yard/suppliers';
import { gate, runFrom, site } from '../unit/helpers';

/**
 * One gate leaf needs one set of hinges. Chain link used to list its standard set AND the self-closing pair on pool jobs.
 * "Modes" here: the contractor takeoff and the yard's order list (orderDetail), each with and without a pool. All data is invented.
 */
const HINGES = ['cl-gatehw', 'gate-hinges', 'gate-hinges-self'], LATCHES = ['gate-latch', 'gate-latch-pool'];
const GATES = [{ name: 'single 4 ft', kind: 'walk', opening: 4, leaves: 1 }, { name: 'double 10 ft', kind: 'double', opening: 10, leaves: 2 }] as const;
const plan = (g: (typeof GATES)[number]) => { const r = runFrom([{ len: 80 }]); return site([r], [gate(r.segments[0]!.id, 30, g.opening, g.kind)]); };
const count = (lines: { id: string; qty: number }[], ids: string[]) => Object.fromEntries(lines.filter(l => ids.includes(l.id)).map(l => [l.id, l.qty]));

describe('pool gate hinges: the takeoff engine', () => {
  for (const orderDetail of [false, true]) for (const g of GATES) for (const poolGate of [false, true])
    it(`${orderDetail ? 'yard order' : 'contractor'} list, ${g.name}, ${poolGate ? 'pool' : 'no pool'}: every fence type gets one hinge set per leaf`, () => {
      const systems = orderDetail ? YARD_SYSTEMS : SYSTEMS;
      expect(systems.map(s => s.spec.kind)).toEqual(expect.arrayContaining(['wood', 'chainlink', 'vinyl']));
      for (const s of systems) {
        const o = optionFor('Test', s.id), t = takeoff(plan(g), { ...o, spec: { ...o.spec, orderDetail, poolGate } }, defaultBook(), defaultRates()), lines = t.lines.map(l => ({ id: l.itemId, qty: l.qty }));
        const standard = o.spec.kind === 'chainlink' ? 'cl-gatehw' : 'gate-hinges';
        expect(count(lines, HINGES), s.id).toEqual({ [poolGate ? 'gate-hinges-self' : standard]: g.leaves });
        expect(count(lines, LATCHES), s.id).toEqual({ [poolGate ? 'gate-latch-pool' : 'gate-latch']: 1 });
        expect(count(lines, ['gate-drop']), s.id).toEqual(g.kind === 'double' ? { 'gate-drop': 1 } : {});
      }
    });
});

describe('pool gate hinges: all three sample yards', () => {
  for (const s of demoSuppliers()) for (const g of GATES) it(`${s.brand.name}, ${g.name}: the pool changes only the hinges and the latch, and the price by exactly that`, () => {
    for (const st of s.styles) for (const h of st.heights) {
      const d = { ...freshDesign(s), site: plan(g), house: null, styleId: st.id, heightFt: h }, dry = estimate(s, d), pool = estimate(s, { ...d, pool: true }), at = (role: string) => findItem(s.catalog, role, styleOf(s, st.id).line)!.cents;
      const hinge = dry.spec.kind === 'chainlink' ? 'cl-gatehw' : 'gate-hinges', where = `${st.id} ${h} ft`, swap = [...HINGES, ...LATCHES], rest = (e: typeof dry) => e.lines.filter(l => !swap.includes(l.role)).map(l => [l.sku, l.qty, l.total]);
      expect(rest(pool), where).toEqual(rest(dry));
      expect(pool.lines.filter(l => swap.includes(l.role)).map(l => [l.role, l.qty]), where).toEqual([['gate-hinges-self', g.leaves], ['gate-latch-pool', 1]]);
      expect(pool.missing, where).toBe(0);
      expect(pool.subtotal - dry.subtotal, where).toBe(g.leaves * (at('gate-hinges-self') - at(hinge)) + at('gate-latch-pool') - at('gate-latch'));
      const rows = parseCsv(bomCsv({ yard: s.brand.name, ref: '', lines: leadLines(pool), prices: true }));
      expect(rows.filter(r => /hinge/i.test(r[2]!)).map(r => [r[1], r[3]]), where).toEqual([[findItem(s.catalog, 'gate-hinges-self')!.sku, String(g.leaves)]]);
      expect(rows.slice(1).reduce((a, r) => a + Math.round(+r[6]! * 100), 0), where).toBe(pool.subtotal);
    }
  });
});
