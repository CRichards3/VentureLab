import { describe, expect, it } from 'vitest';
import { catalogGaps, estimate } from '../../src/yard/estimate';
import { demoLeads, demoSuppliers, freshDesign, SHAPES, shape } from '../../src/yard/suppliers';
describe('demo yards', () => {
  for (const s of demoSuppliers()) {
    it(`${s.brand.name}: every fence, height and gate it offers has a price`, () => expect(catalogGaps(s).map(g => `${g.style.id} ${g.heightFt} ${g.role}`)).toEqual([]));
    it(`${s.brand.name}: no SKU is used twice`, () => { const k = s.catalog.map(c => c.sku); expect(new Set(k).size).toBe(k.length); });
    it(`${s.brand.name}: each starting shape gives a clean list`, () => { for (const sh of SHAPES) for (const st of s.styles) for (const h of st.heights) { const e = estimate(s, { ...freshDesign(s), ...shape(sh.id), styleId: st.id, heightFt: h }); expect(e.blocked, `${sh.id} ${st.id} ${h}: ${e.notes.map(n => n.text)}`).toBe(false); expect(e.missing).toBe(0); expect(e.subtotal).toBeGreaterThan(10000); } });
  }
  it('sample requests are marked as samples and add up', () => { const s = demoSuppliers(); demoLeads(s).forEach(l => { expect(l.sample).toBe(true); expect(l.lines.reduce((a, x) => a + Math.round((x.cents ?? 0) * x.qty), 0)).toBe(l.subtotalCents); }); });
});
