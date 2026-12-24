import { describe, expect, it } from 'vitest';
import { designFor, onSheet, orderFor, pointOn, PRODUCTS, sizesFor, start } from '../src/shop/catalog';
import { draw } from '../src/shop/data';
import { localFrame } from '../src/engine/geo';
import { parseOrders, planOrder } from '../src/order/order';
import { printChecks } from '../src/engine/checks';
describe('practice shop', () => {
  it.each(PRODUCTS.map(p => [p.id, p] as const))('%s draws at every size and color it offers, and passes the print checks', (_, p) => {
    expect(p.palettes.length).toBeGreaterThan(1);
    for (const [size] of sizesFor(p)) { const s = draw(designFor({ ...start(p), size })); expect(printChecks(s).lines.filter(l => !l.ok).map(l => `${size}: ${l.label} ${l.value}`)).toEqual([]); }
    for (const [palette] of p.palettes) expect(draw(designFor({ ...start(p), palette })).nodes.length).toBeGreaterThan(3);
  });
  it.each(PRODUCTS.filter(p => p.pin).map(p => [p.id, p] as const))('%s: a moved mark lands where it was tapped, the sheet stays still and the printed position follows', (_, p) => {
    const s0 = draw(designFor(start(p))), g = pointOn(s0, s0.w * 0.4, s0.h * 0.3)!, c = { ...start(p), at: `${g.lat.toFixed(5)}, ${g.lon.toFixed(5)}` }, d = designFor(c), s1 = draw(d), xy = onSheet(s1, d.markers[0])!;
    expect(Math.hypot(xy[0] - s0.w * 0.4, xy[1] - s0.h * 0.3)).toBeLessThan(1); expect(d.spot).toMatchObject({ lat: d.markers[0].lat, lon: d.markers[0].lon });
    const back = pointOn(s1, 10, 10)!, was = pointOn(s0, 10, 10)!; expect(Math.hypot(...localFrame(was).fwd(back))).toBeLessThan(60);
  });
  it('writes orders that the workshop tool reads back unchanged', () => {
    for (const p of PRODUCTS) { const c = { ...start(p), title: 'Read me back', size: sizesFor(p)[0][0] }, { orders } = parseOrders(JSON.stringify({ orders: [orderFor('HP-1', c)] })), plan = planOrder(orders[0]); expect(plan.design.title).toBe('Read me back'); expect(plan.design.size).toBe(c.size); expect(plan.bleed).toBeCloseTo(3.175); expect(plan.formats).toEqual(['pdf', 'png']); }
  });
  it('keeps a street address for a person to look up, and takes a pasted position there', () => {
    const p = PRODUCTS.find(x => x.id === 'front-door')!; expect(orderFor('a', { ...start(p), at: '9 Elm Street' }).design!.spot).toEqual(p.base.spot); expect(orderFor('a', { ...start(p), at: '44.4759, -73.2121' }).design!.spot).toEqual({ lat: 44.4759, lon: -73.2121 });
  });
});
