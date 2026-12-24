import type { Job } from '../engine/types';
import { priceOption } from '../engine/pricing';
import { stakeOut } from '../engine/layout';
import { segLength, turnAt } from '../engine/geometry';
import { fmtFt, num, plural } from '../engine/units';
import { INK, M, Sheet, STEEL, W, ZINC } from './base';
import { drawPlan } from './plan';

/** Internal: stake-out, holes and a materials order. Carries quantities and hours, never prices. */
export function crewPdf(job: Job, optionId: string) {
  const o = job.options.find(x => x.id === optionId) ?? job.options[0]!, p = priceOption(job, o), t = p.takeoff, sp = o.spec, l = t.layout;
  const s = new Sheet(`Crew sheet ${job.proposal.number}   Internal`, q => { q.font('head', 12, STEEL).text(`Crew sheet ${job.proposal.number}, ${job.customer.name}`, M, q.y + 2); q.y += 20; });
  s.font('head', 28).text('Crew sheet', M, 62); s.font('bold', 10, STEEL).text('Internal. Do not give to the customer.', M, 77);
  s.font('head', 18).text(o.title, W - M, 58, { align: 'right' }); s.font('body', 10).text(`${o.tier} option   Job ${job.proposal.number}`, W - M, 73, { align: 'right' });
  if (job.sample) s.font('bold', 9, STEEL).text('Sample job', W - M, 86, { align: 'right' });
  s.string(M, W - M, 98, 12);
  s.font('head', 15).text(job.customer.name || 'Customer', M, 120); s.font('body', 10.5).text(job.customer.address, M, 134).text(job.customer.phone, M, 147);
  const facts: [string, string][] = [['Holes', String(t.posts.length)], ['Hole depth', `${t.holeDepthIn} in`], ['Labor', `${num(t.laborHours)} hr`], ['Days', `${num(Math.ceil(t.crewDays * 2) / 2)}`]];
  facts.forEach(([k, v], i) => { const x = W - M - (facts.length - i) * 76; s.box(x + 4, 107, 72, 42, ZINC); s.font('body', 8.5, STEEL).text(k, x + 10, 119); s.font('head', 19).text(v, x + 10, 140); });
  s.y = 158; drawPlan(s, job.site, l, M, s.y, W - 2 * M, 390, { numbers: true }); s.y += 398;
  s.heading('Holes and posts', 12);
  const nG = t.posts.filter(q => q.post.type === 'gate').length;
  s.bullets([
    `${plural(t.posts.length - nG, 'hole')} at ${sp.holeDiaIn} in wide${nG ? `, ${plural(nG, 'gate post hole')} at ${sp.gateHoleDiaIn} in wide` : ''}. Dig ${t.holeDepthIn} in: ${sp.gravelIn} in gravel, then ${t.embedIn} in of post and concrete.`,
    `Longest bay ${fmtFt(Math.max(0, ...l.stretches.flatMap(x => x.bays)))}, limit ${fmtFt(sp.maxSpacingFt)}. Rails: ${sp.kind === 'wood' ? sp.rails : 'per system'}.`,
    job.locateTicket ? `811 ticket ${job.locateTicket}. Check that the marks are still visible before you dig.` : 'NO 811 TICKET NUMBER ON FILE. Do not dig until the utility lines are marked.',
    ...job.site.obstacles.map(b => `${b.note || b.kind}${b.extraHours ? ` (${b.extraHours} hr allowed)` : ''}${b.kind === 'utility' ? ': hand dig near it' : ''}.`),
    ...(job.customer.notes ? [`Notes: ${job.customer.notes}`] : []),
  ], M, W - 2 * M);
  s.page(); s.heading('Stake-out', 10); s.font('body', 9.5, STEEL).text('Post centers, measured from the start of each side.', M, s.y); s.y += 16;
  let k = 0;
  job.site.runs.forEach((r, ri) => r.segments.forEach((g, i) => {
    k++; const marks = stakeOut(l, g.id); if (!marks.length) return; const turn = turnAt(r, i);
    const cols = 6, rows = Math.ceil(marks.length / cols), cw = (W - 2 * M) / cols; s.need(26 + Math.min(rows, 8) * 17);
    s.font('head', 13).text(`${job.site.runs.length > 1 ? `Run ${ri + 1}, side` : 'Side'} ${k}: ${fmtFt(segLength(r, i))}`, M, s.y);
    s.font('body', 9.5, STEEL).text([turn !== null && Math.abs(turn) >= 1 ? `turn ${Math.abs(Math.round(turn))} degrees ${turn > 0 ? 'right' : 'left'}` : '', g.slopePct ? `${g.slopePct}% slope, ${g.grade === 'step' ? 'stepped' : 'follow grade'}` : '', g.tearOut !== 'none' ? 'tear out old fence first' : ''].filter(Boolean).join(', '), W - M, s.y, { align: 'right' }); s.y += 6;
    marks.forEach((m, j) => { const c = j % cols; if (c === 0) { if (j) s.y += 17; s.need(20); } const x = M + c * cw; s.box(x, s.y, cw - 3, 15, m.post.type === 'line' ? ZINC : INK); const ink = m.post.type === 'line' ? INK : ([255, 255, 255] as [number, number, number]); s.font('bold', 9, ink).text(`${m.post.n}`, x + 5, s.y + 10.8); s.font('body', 9, ink).text(fmtFt(m.at), x + 22, s.y + 10.8); if (m.post.type !== 'line') s.font('body', 7.5, ink).text(m.post.type, x + cw - 7, s.y + 10.6, { align: 'right' }); });
    s.y += 34;
  }));
  // materials order on its own page so it can go to the yard
  s.page(); s.y += 4; s.font('head', 28).text('Materials order', M, s.y + 14); s.font('body', 10).text(`Job ${job.proposal.number}   Deliver to: ${job.customer.address || 'to be confirmed'}`, M, s.y + 30); s.font('body', 9.5, STEEL).text('Waste is already in these quantities.', M, s.y + 43); s.y += 50;
  for (const grp of ['Posts and concrete', 'Fence', 'Gates'] as const) {
    const ls = t.lines.filter(x => x.group === grp && x.isMaterial); if (!ls.length) continue; s.heading(grp, 12);
    for (const x of ls) { s.need(20); s.box(M, s.y - 9, 10, 10, null, INK, 1); s.font('head', 15).text(num(x.qty), M + 58, s.y, { align: 'right' }); s.font('body', 10.5, STEEL).text(x.unit, M + 64, s.y); s.font('body', 10.5).text(x.label, M + 104, s.y); s.line(M, s.y + 6, W - M, s.y + 6, 0.4); s.y += 19; }
  }
  const rest = t.lines.filter(x => x.group === 'Labor' || x.group === 'Tear-out and haul');
  s.heading('Hours to plan for');
  rest.forEach(x => { s.need(18); s.font('head', 13).text(num(x.qty), M + 40, s.y, { align: 'right' }); s.font('body', 10.5).text(x.unit, M + 46, s.y).text(x.label, M + 80, s.y); s.y += 16; });
  s.doc.setProperties({ title: `Crew sheet ${job.proposal.number}` });
  return s.finish();
}
