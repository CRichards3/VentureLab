import type { FenceSpec, Job, Site } from './types';
import { priceOption, splitDeposit, type Priced } from './pricing';
import { segLength } from './geometry';
import { stepGap } from './layout';
import { fmtFt, money, num, plural, round } from './units';

/** Everything the customer document is allowed to know. Built field by field: nothing internal is ever copied in. */
export interface ProposalView {
  company: { name: string; phone: string; email: string; address: string; license: string };
  customer: { name: string; address: string; phone: string; email: string };
  number: string; date: string; validUntil: string; sample: boolean;
  scope: string[];
  options: { id: string; tier: string; title: string; blurb: string; features: string[]; priceCents: number; taxCents: number; totalCents: number }[];
  taxPct: number;
  inclusions: string[]; exclusions: string[]; beforeWeDig: string[];
  deposit: { label: string; pct: number; amounts: number[] }[];
  startWindow: string;
}
const LOCATE = 'We request a public utility locate through 811 before any hole is dug. Work starts only after the lines are marked.';
const PRIVATE = '811 does not mark private lines. Please show us any sprinkler, pool, gas grill, outbuilding power, septic or invisible dog fence lines.';

export function addDays(iso: string, n: number): string { const [y, m, d] = iso.split('-').map(Number); const t = new Date(Date.UTC(y || 2026, (m || 1) - 1, (d || 1) + n)); return t.toISOString().slice(0, 10); }
export const longDate = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1)).toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' }); };
const TEAR: Record<string, string> = { wood: 'wood', chainlink: 'chain link', vinyl: 'vinyl', other: 'existing' };

export function autoScope(site: Site): string[] {
  const out: string[] = [];
  let total = 0; const tear = new Map<string, number>(); let stepped = 0, sloped = 0;
  for (const r of site.runs) r.segments.forEach((s, i) => { const L = segLength(r, i); total += L; if (s.tearOut !== 'none') tear.set(s.tearOut, (tear.get(s.tearOut) ?? 0) + L); if (s.slopePct) { if (s.grade === 'step') stepped++; else sloped++; } });
  const walk = site.gates.filter(g => g.kind === 'walk'), dbl = site.gates.filter(g => g.kind === 'double');
  const gates = [...walk.map(g => `one ${fmtFt(g.opening)} walk gate`), ...dbl.map(g => `one ${fmtFt(g.opening)} double gate`)];
  out.push(`Build a fence line ${num(total, 1)} ft long, as drawn${gates.length ? `, including ${gates.join(' and ')}` : ''}.`);
  for (const [k, ft] of tear) out.push(`Take out and haul away ${num(ft, 1)} ft of ${TEAR[k]} fence.`);
  if (stepped) out.push(`Step the fence down the slope on ${plural(stepped, 'side')}, keeping each section level.`);
  if (sloped) out.push(`Follow the slope of the ground on ${plural(sloped, 'side')}.`);
  return out;
}
export function features(sp: FenceSpec, p: Priced): string[] {
  const t = p.takeoff, max = Math.max(0, ...t.layout.stretches.flatMap(s => s.bays)), out: string[] = [];
  out.push(`${t.posts.length} posts set ${t.embedIn} in deep in concrete, no more than ${fmtFt(Math.ceil(max * 2 - 1e-6) / 2)} apart`);
  if (sp.kind === 'wood') {
    const sc = sp.species === 'cedar' ? 'Cedar' : 'Treated pine';
    out.push(sp.woodStyle === 'privacy' ? `${sc} boards, side by side` : sp.woodStyle === 'spaced' ? `${sc} boards with a ${sp.picketGapIn} in gap` : `${sc} boards overlapped ${sp.overlapIn} in`);
    out.push(`${sp.rails} treated rails between posts`);
    if (sp.capTrim) out.push('Cap and trim boards along the top');
  } else if (sp.kind === 'chainlink') { out.push(`${sp.coating === 'black' ? 'Black coated' : 'Galvanized'} steel mesh`); out.push('Steel top rail and bottom tension wire'); }
  else { out.push('White vinyl privacy panels'); out.push('Capped posts, stiffened at gates'); }
  const gap = stepGap(t.layout); if (gap > 1 / 12) out.push(`Stepped sections leave up to ${fmtFt(gap)} open under the low end`);
  return out;
}
export function buildProposal(job: Job): ProposalView {
  const priced = job.options.filter(o => o.enabled).map(o => priceOption(job, o));
  const c = job.company, u = job.customer, p = job.proposal;
  const splits = priced.map(x => splitDeposit(x.total, p.deposit.map(d => d.pct)));
  const before = [LOCATE, PRIVATE];
  if (p.permitBy === 'contractor') before.push('We apply for the fence permit. The fee is in the price unless it is listed under Not included.');
  if (p.permitBy === 'customer') before.push('Please confirm with your town or county whether a fence permit is needed, and get it before the start date.');
  before.push('Please confirm the property line and any HOA rules on height, style and setback before you sign.');
  return {
    company: { name: c.name, phone: c.phone, email: c.email, address: c.address, license: c.license },
    customer: { name: u.name, address: u.address, phone: u.phone, email: u.email },
    number: p.number, date: p.date, validUntil: addDays(p.date, p.validDays), sample: job.sample,
    scope: p.scope.trim() ? p.scope.split('\n').map(s => s.trim()).filter(Boolean) : autoScope(job.site),
    options: priced.map(x => ({ id: x.option.id, tier: priced.length > 1 ? x.option.tier : 'Price', title: x.option.title, blurb: x.option.blurb, features: features(x.option.spec, x), priceCents: x.price, taxCents: x.tax, totalCents: x.total })),
    taxPct: job.rates.customerTaxPct,
    inclusions: p.inclusions.filter(s => s.trim()), exclusions: p.exclusions.filter(s => s.trim()), beforeWeDig: before,
    deposit: p.deposit.map((d, i) => ({ label: d.label, pct: d.pct, amounts: splits.map(s => s[i]!) })),
    startWindow: p.startWindow,
  };
}
/** Problems that must be fixed before a document goes out. */
export function documentBlocks(job: Job): string[] {
  const out: string[] = [], on = job.options.filter(o => o.enabled);
  if (!on.length) out.push('Turn on at least one fence option.');
  const seen = new Set<string>();
  on.forEach(o => priceOption(job, o).issues.filter(i => i.level === 'error').forEach(i => { if (!seen.has(i.message)) { seen.add(i.message); out.push(i.message); } }));
  const s = round(job.proposal.deposit.reduce((a, d) => a + d.pct, 0), 2);
  if (s !== 100) out.push(`The payment schedule adds up to ${s}%, not 100%.`);
  if (job.proposal.deposit.some(d => d.pct < 0)) out.push('A payment step is below zero.');
  return out;
}
export function draftEmail(v: ProposalView): { subject: string; body: string } {
  const first = v.customer.name.trim().split(/\s+/)[0] || 'there';
  return {
    subject: `Fence proposal ${v.number}${v.customer.address ? ' for ' + v.customer.address.split(',')[0] : ''}`,
    body: [`Hi ${first},`, '', `Thanks for walking the fence line with me. The proposal is attached, with a scale drawing.`, '', ...v.options.map(o => `${o.tier}: ${o.title}, ${money(o.totalCents, true)}${o.taxCents ? ' including tax' : ''}`), '', `Pick an option, sign the last page and send it back. The prices hold until ${longDate(v.validUntil)}.`, '', 'Before we dig, we have the public utility lines marked through 811. If you have sprinklers, a pool or other private lines, let me know where they run.', '', v.company.name, v.company.phone].join('\n'),
  };
}
export function draftText(v: ProposalView): string {
  const first = v.customer.name.trim().split(/\s+/)[0] || 'there', lo = Math.min(...v.options.map(o => o.totalCents)), hi = Math.max(...v.options.map(o => o.totalCents));
  return `Hi ${first}, it's ${v.company.name}. Your fence proposal is ready: ${v.options.length > 1 ? `${v.options.length} options from ${money(lo, true)} to ${money(hi, true)}` : money(lo, true)}, good until ${longDate(v.validUntil)}. I'll send the PDF now. Any questions, call me on ${v.company.phone}.`;
}
