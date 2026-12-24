import type { Site } from '../engine/types';
import type { Layout } from '../engine/layout';
import { longDate, type ProposalView } from '../engine/proposal';
import { money } from '../engine/units';
import { H, INK, M, PINK, Sheet, STEEL, W, ZINC } from './base';
import { drawPlan, planHeight } from './plan';

/** Customer document. Takes the whitelisted view only, plus geometry for the drawing. */
export function proposalPdf(v: ProposalView, site: Site, layout: Layout, planNote: string) {
  const s = new Sheet(`${v.company.name}   Proposal ${v.number}`, p => { p.font('head', 12, STEEL).text(`${v.company.name}, proposal ${v.number}`, M, p.y + 2); p.y += 20; });
  const right = W - M;
  // letterhead
  s.font('head', 30); const nm = s.fit(v.company.name, 330, 30, 16); s.font('head', nm).text(v.company.name, M, 62);
  s.font('body', 9.5, STEEL).text([v.company.phone, v.company.email].filter(Boolean).join('   '), M, 77).text([v.company.address, v.company.license && `License ${v.company.license}`].filter(Boolean).join('   '), M, 89);
  s.font('head', 22).text('Fence proposal', right, 60, { align: 'right' });
  s.font('body', 9.5, INK).text(`No. ${v.number}`, right, 75, { align: 'right' }).text(longDate(v.date), right, 87, { align: 'right' }); s.font('bold', 9.5).text(`Prices hold until ${longDate(v.validUntil)}`, right, 99, { align: 'right' });
  if (v.sample) s.font('bold', 9, STEEL).text('Sample job with sample prices. Not an offer.', M, 101);
  s.string(M, right, 114, 12);
  s.font('body', 9.5, STEEL).text('Prepared for', M, 136); s.font('head', 18).text(v.customer.name || 'Customer', M, 153); s.font('body', 10.5).text(v.customer.address, M, 167);
  s.y = 180;
  const rows = (xs: string[], size: number, lead: number) => { s.font('body', size); return xs.reduce((a, t) => a + s.wrap(t, W - 2 * M - 12).length * lead + 1.5, 0); };
  // The drawing takes whatever the scope and the digging notes leave free on page one.
  const PH = planHeight(site, W - 2 * M, Math.max(290, H - 50 - s.y - rows(v.scope, 10.5, 13.8) - rows(v.beforeWeDig, 10, 13.2) - 78 - 35));
  drawPlan(s, site, layout, M, s.y, W - 2 * M, PH, { numbers: false }); s.y += PH + 12;
  s.font('body', 8.5, STEEL); s.wrap(planNote, W - 2 * M).forEach(l => { s.text(l, M, s.y); s.y += 11; });
  s.heading('The work', 12); s.bullets(v.scope, M, W - 2 * M, 10.5, 13.8);
  s.heading('Before we dig', 12); s.bullets(v.beforeWeDig, M, W - 2 * M);

  // options
  s.page(); s.heading(v.options.length > 1 ? 'Pick one option' : 'Your fence', 10);
  const n = v.options.length, gap = 12, cw = (W - 2 * M - gap * (n - 1)) / n, top = s.y - 4;
  // measure first, so all columns share one height
  const cols = v.options.map(o => { s.font('head', 17); const title = s.wrap(o.title, cw - 24); s.font('body', 9.5); const blurb = s.wrap(o.blurb, cw - 24), feats = o.features.map(f => s.wrap(f, cw - 36)); return { o, title, blurb, feats }; });
  const tl = Math.max(...cols.map(c => c.title.length)), bl = Math.max(...cols.map(c => c.blurb.length)), fl = Math.max(...cols.map(c => c.feats.reduce((a, f) => a + f.length * 12 + 3, 0)));
  const hgt = 30 + tl * 17 + 44 + (v.taxPct ? 12 : 0) + bl * 12 + 8 + fl + (n > 1 ? 28 : 4);
  cols.forEach((c, i) => {
    const x = M + i * (cw + gap); s.box(x, top, cw, hgt, null, INK, 1); s.box(x, top, cw, 22, INK); s.font('head', 13, [255, 255, 255]).text(c.o.tier, x + 12, top + 15.5);
    let y = top + 40; s.font('head', 17); c.title.forEach((t, k) => s.text(t, x + 12, y + k * 17)); y += tl * 17 + 16;
    const p = money(c.o.totalCents, true); s.font('head', 32); const z = s.fit(p, cw - 24, 32, 16); s.font('head', z).text(p, x + 12, y); y += 12;
    if (v.taxPct) { s.font('body', 8.5, STEEL).text(`${money(c.o.priceCents, true)} + ${money(c.o.taxCents)} tax`, x + 12, y); y += 12; }
    s.line(x + 12, y - 2, x + cw - 12, y - 2, 1.6, PINK); y += 13;
    s.font('body', 9.5); c.blurb.forEach((t, k) => s.text(t, x + 12, y + k * 12)); y += bl * 12 + 8;
    c.feats.forEach(f => { s.box(x + 12, y - 5.2, 3.6, 3.6, INK); s.font('body', 9.5); f.forEach(t => { s.text(t, x + 22, y); y += 12; }); y += 3; });
    if (n > 1) { s.box(x + 12, top + hgt - 24, 13, 13, [255, 255, 255], INK, 1.2); s.font('bold', 10).text('I choose this option', x + 31, top + hgt - 13.5); }
  });
  s.y = top + hgt + 6;

  // included / not included, in two columns
  const colW = (W - 2 * M - 24) / 2; s.font('body', 10);
  const hOf = (xs: string[]) => { s.font('body', 10); return xs.reduce((a, t) => a + s.wrap(t, colW - 12).length * 13.2 + 1.5, 0); };
  s.need(50 + Math.min(300, Math.max(hOf(v.inclusions), hOf(v.exclusions)))); s.y += 16;
  const y0 = s.y; let yMax = y0;
  ([['Included', v.inclusions, M], ['Not included', v.exclusions, M + colW + 24]] as const).forEach(([t, xs, x]) => { if (!xs.length) return; s.y = y0; s.font('head', 17).text(t, x, s.y); s.y += 6; s.line(x, s.y, x + colW, s.y, 1.2, INK); s.y += 14; s.bullets(xs, x, colW); yMax = Math.max(yMax, s.y); });
  s.y = yMax;

  // payment schedule
  // payments, start date and signature stay together: a lone signature page is easy to lose
  s.need(44 + v.deposit.length * 18 + 30 + 18 + 118); s.heading('Payments');
  const cx = (i: number) => W - M - (n - 1 - i) * 92; s.font('bold', 9.5, STEEL); v.options.forEach((o, i) => s.text(o.tier, cx(i), s.y, { align: 'right' })); s.y += 15;
  v.deposit.forEach(p => { s.font('body', 10.5).text(`${p.label} (${p.pct}%)`, M, s.y); p.amounts.forEach((a, i) => s.text(money(a), cx(i), s.y, { align: 'right' })); s.line(M, s.y + 5, W - M, s.y + 5, 0.4); s.y += 18; });
  s.font('bold', 10.5).text('Total', M, s.y); v.options.forEach((o, i) => s.text(money(o.totalCents), cx(i), s.y, { align: 'right' })); s.y += 6;
  if (v.startWindow) { s.y += 14; s.font('bold', 10.5).text('Start date', M, s.y); s.font('body', 10.5).text(v.startWindow, M + 62, s.y); s.y += 2; }

  // signature
  if (s.y + 118 > H - 44) s.page();
  s.y += 20; const sy = s.y; s.box(M, sy, W - 2 * M, 96, ZINC); s.font('head', 17).text('Go ahead', M + 14, sy + 24); s.font('body', 10); s.wrap(`I accept this proposal ${n > 1 ? 'for the option ticked above' : 'as described above'}, with the payments shown. Prices hold until ${longDate(v.validUntil)}.`, W - 2 * M - 28).forEach((l, i) => s.text(l, M + 14, sy + 40 + i * 13));
  const ly = sy + 78, w3 = (W - 2 * M - 28 - 32) / 5; let x = M + 14;
  for (const [t, u] of [['Signature', 2], ['Printed name', 2], ['Date', 1]] as const) { s.line(x, ly, x + w3 * u, ly, 1, INK); s.font('body', 8.5, STEEL).text(t, x, ly + 11); x += w3 * u + 16; }
  s.y = sy + 96;
  s.doc.setProperties({ title: `Fence proposal ${v.number}`, author: v.company.name });
  return s.finish();
}
