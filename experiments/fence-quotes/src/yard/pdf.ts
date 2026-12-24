import type { Estimate } from './estimate';
import { describeStyle } from './estimate';
import type { Design, Supplier } from './model';
import { H, INK, M, RULE, Sheet, STEEL, W, ZINC, type RGB } from '../pdf/base';
import { drawPlan, planHeight } from '../pdf/plan';
import { fmtFt, money, num, plural } from '../engine/units';
import { onColor } from './color';
const rgb = (h: string): RGB => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

/** The customer's copy, or the yard's pick list. Same numbers, different headings. */
export function planPdf(s: Supplier, d: Design, e: Estimate, o: { kind: 'customer' | 'yard'; ref?: string; who?: string[]; prices: 'exact' | 'range' | 'hidden'; date?: string; logoPng?: string | null }) {
  const show = o.prices === 'exact', brand = rgb(s.brand.primary), on = rgb(onColor(s.brand.primary));
  const sh = new Sheet(`${s.brand.name}  ${s.phone}  ${o.ref ? 'Request ' + o.ref : 'Fence plan'}${s.sample ? '  SAMPLE YARD, SAMPLE PRICES' : ''}`);
  sh.box(0, 0, W, 76, brand); let tx = M;
  if (o.logoPng) { try { sh.doc.addImage(o.logoPng, 'PNG', M, 16, 44, 44); tx = M + 56; } catch { /* a logo that will not draw is left out */ } }
  sh.font('head', 1, on); const z = sh.fit(s.brand.name, 330, 26, 14); sh.font('head', z, on).text(s.brand.name, tx, 40); sh.font('body', 10, on).text([s.phone, s.branches[0]?.address].filter(Boolean).join('   '), tx, 56);
  sh.font('head', 18, on).text(o.kind === 'yard' ? 'Pick list' : 'Fence plan', W - M, 38, { align: 'right' }); sh.font('body', 10, on).text([o.ref, o.date].filter(Boolean).join('   '), W - M, 54, { align: 'right' });
  sh.y = 106; sh.font('head', 24).text(`${describeStyle(e)}`, M, sh.y); sh.y += 17;
  sh.font('body', 12, STEEL).text(`${fmtFt(e.feet)} of fence line, ${plural(e.layout.posts.length, 'post')}, ${plural(e.layout.gates.length, 'gate')}`, M, sh.y); sh.y += 14;
  if (o.who?.length) { sh.y += 4; for (const w of o.who.flatMap(x => sh.font('body', 11).wrap(x, W - 2 * M))) { sh.need(14); sh.font('body', 11).text(w, M, sh.y); sh.y += 14; } }
  const ph = planHeight(d.site, W - 2 * M, 300); sh.need(ph + 10); drawPlan(sh, d.site, e.layout, M, sh.y, W - 2 * M, ph, { numbers: false }); sh.y += ph + 8;
  sh.heading('Parts list', 14);
  const X = { q: M + 34, u: M + 40, sku: M + 82, n: M + 178, p: W - M - 74, t: W - M }, lines = e.lines.filter(l => !l.leftOut);
  const head = () => { sh.font('bold', 9, STEEL).text('Qty', X.q, sh.y, { align: 'right' }).text('SKU', X.sku, sh.y).text('Item', X.n, sh.y); if (show) sh.text('Each', X.p, sh.y, { align: 'right' }).text('Total', X.t, sh.y, { align: 'right' }); sh.y += 5; sh.line(M, sh.y, W - M, sh.y); sh.y += 13; };
  head(); let g = '';
  for (const l of lines) {
    const w = sh.font('body', 10.5).wrap(l.name, (show ? X.p - 48 : W - M) - X.n), hgt = w.length * 13 + 4;
    if (sh.y + hgt + (l.group !== g ? 20 : 0) > H - 54) { sh.page(); sh.y += 10; head(); }
    if (l.group !== g) { g = l.group; sh.y += 3; sh.box(M, sh.y - 11, W - 2 * M, 16, ZINC); sh.font('bold', 10.5).text(g, M + 6, sh.y + 1); sh.y += 19; }
    sh.font('bold', 11).text(num(l.qty), X.q, sh.y, { align: 'right' }); sh.font('body', 9, STEEL).text(l.unit, X.u, sh.y); sh.font('body', 9.5).text(l.sku || 'ask', X.sku, sh.y); sh.font('body', 10.5); w.forEach((t, i) => sh.text(t, X.n, sh.y + i * 13));
    if (show) sh.text(l.cents === null ? 'ask' : money(l.cents), X.p, sh.y, { align: 'right' }).text(l.total === null ? 'ask' : money(l.total), X.t, sh.y, { align: 'right' });
    if (o.kind === 'yard') sh.box(M, sh.y - 8.5, 9, 9, null, RULE, 0.9);
    sh.y += hgt;
  }
  sh.line(M, sh.y - 6, W - M, sh.y - 6, 1, INK); sh.need(70); sh.y += 10;
  const row = (a: string, b: string, big = false) => { sh.font(big ? 'head' : 'body', big ? 18 : 11.5).text(a, X.p - 60, sh.y, { align: 'right' }).text(b, X.t, sh.y, { align: 'right' }); sh.y += big ? 22 : 16; };
  if (show) { row('Materials', money(e.subtotal)); if (e.tax) row(`Sales tax ${s.settings.taxPct}%`, money(e.tax)); row(e.tax ? 'Estimated total' : 'Estimated materials', money(e.total), true); if (e.missing) row('', `${plural(e.missing, 'item')} not priced yet`); }
  else if (o.prices === 'range') { const p = s.settings.rangePct / 100, r = (c: number) => money(Math.round(c / 1000) * 1000, true); row('Materials, about', `${r(e.subtotal * (1 - p))} to ${r(e.subtotal * (1 + p))}`, true); }
  else sh.font('body', 11.5).text(`${s.brand.name} will confirm the price.`, M, sh.y), (sh.y += 18);
  const drop = d.leaveOut.filter(r => e.lines.some(l => l.role === r)); if (drop.length) { sh.font('body', 10.5, STEEL).wrap(`Left off at the customer's request: ${e.lines.filter(l => l.leftOut).map(l => l.name).join('; ')}.`, W - 2 * M).forEach(t => { sh.need(14); sh.font('body', 10.5, STEEL).text(t, M, sh.y); sh.y += 13; }); }
  sh.heading('Check before you order'); sh.bullets([...e.notes.map(n => n.text), 'This is an estimate from the measurements entered, on level, diggable ground. It is not an engineered design. Measure again before you buy.'], M, W - 2 * M);
  sh.heading('How the numbers were worked out', 12); sh.bullets(lines.map(l => `${l.name}: ${l.why.join(' ')}`), M, W - 2 * M, 9, 11.6);
  return sh.finish();
}
