import type { FenceOption, Issue, Job } from './types';
import { takeoff, type Takeoff } from './takeoff';

/** Margin is profit as a share of the PRICE. Markup is profit as a share of the COST. */
export const marginToMarkup = (m: number) => (m >= 100 ? Infinity : (m / (100 - m)) * 100);
export const markupToMargin = (k: number) => (k / (100 + k)) * 100;
export function sellPrice(costCents: number, mode: 'margin' | 'markup', pct: number): number {
  const p = Math.max(0, pct);
  return mode === 'margin' ? costCents / (1 - Math.min(p, 95) / 100) : costCents * (1 + p / 100);
}
export interface Priced {
  option: FenceOption; takeoff: Takeoff;
  materials: number; materialsTax: number; labor: number; haul: number; extras: number; direct: number; overhead: number; cost: number;
  profit: number; price: number; minimumApplied: boolean; tax: number; total: number;
  marginPct: number; markupPct: number; grossMarginPct: number; perFt: number; issues: Issue[];
}
export function priceOption(job: Job, option: FenceOption): Priced {
  const r = job.rates, t = takeoff(job.site, option, job.book, r), issues = [...t.issues];
  const sum = (f: (l: Takeoff['lines'][number]) => boolean) => t.lines.filter(f).reduce((a, l) => a + l.cents, 0);
  const materials = sum(l => l.isMaterial), labor = sum(l => l.group === 'Labor'), haul = sum(l => !l.isMaterial && l.group !== 'Labor');
  const materialsTax = Math.round((materials * r.materialsTaxPct) / 100);
  const extras = job.extras.reduce((a, e) => a + Math.round(e.qty * e.unitCents), 0);
  const direct = materials + materialsTax + labor + haul + extras;
  const overhead = Math.round((direct * r.overheadPct) / 100), cost = direct + overhead;
  if (r.profitMode === 'margin' && r.profitPct > 95) issues.push({ level: 'error', code: 'margin-high', message: 'Margin cannot be more than 95% of the price. If you meant markup, switch the setting.' });
  if (r.profitPct < 0) issues.push({ level: 'error', code: 'profit-neg', message: 'Profit cannot be below zero.' });
  const empty = t.layout.posts.length === 0;
  const step = Math.max(1, Math.round(r.roundToCents)), up = (c: number) => Math.ceil(c / step - 1e-9) * step;
  const raw = empty ? 0 : up(sellPrice(cost, r.profitMode, r.profitPct));
  const minimumApplied = !empty && raw < r.minimumCents, price = minimumApplied ? r.minimumCents : raw;
  const tax = Math.round((price * r.customerTaxPct) / 100), profit = empty ? 0 : price - cost, ft = t.layout.fenceFt + t.layout.gateFt;
  return { option, takeoff: t, materials, materialsTax, labor, haul, extras, direct, overhead, cost, profit, price, minimumApplied, tax, total: price + tax, marginPct: price ? (profit / price) * 100 : 0, markupPct: cost ? (profit / cost) * 100 : 0, grossMarginPct: price ? ((price - direct) / price) * 100 : 0, perFt: ft ? price / ft : 0, issues };
}
export const priceJob = (job: Job) => job.options.map(o => priceOption(job, o));

/** Split a total by percentages; the last step takes the rounding so the steps always add up. */
export function splitDeposit(total: number, pcts: number[]): number[] {
  let used = 0;
  return pcts.map((p, i) => { const v = i === pcts.length - 1 ? total - used : Math.round((total * p) / 100); used += v; return v; });
}
