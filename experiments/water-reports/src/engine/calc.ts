import type { Contaminant, Finding, Project, Result } from './types';
import { byId, limitFor, LIBRARY } from './library';
import { clean, fmt, fmtAvg, unitShort } from './units';
import { problemWith } from './parse';

export const yearOf = (d: string) => +d.slice(0, 4);
export const quarterIndex = (d: string) => yearOf(d) * 4 + Math.floor((+d.slice(5, 7) - 1) / 3);
export const quarterName = (q: number) => `Q${(q % 4) + 1} ${Math.floor(q / 4)}`;
export const mean = (a: number[]) => clean(a.reduce((s, x) => s + x, 0) / a.length);

/** Non-detects count as zero whenever numbers are averaged or added. */
export const num = (r: Result) => (r.nd ? 0 : r.value ?? 0);

/**
 * 90th percentile for lead and copper, 40 CFR 141.80(c):
 * fewer than 5 samples: the highest. Exactly 5: average of the two highest.
 * More than 5: sort low to high, take sample number 0.9 x n. When 0.9 x n is not whole
 * we interpolate and return the neighbours, because states handle this differently.
 */
export function percentile90(values: number[]) {
  const v = [...values].sort((a, b) => a - b); const n = v.length;
  if (!n) return null;
  if (n < 5) return { value: v[n - 1], method: `${n} sample${n > 1 ? 's' : ''}: fewer than five, so the highest result is used.` };
  if (n === 5) return { value: clean((v[3] + v[4]) / 2), method: 'Five samples: the average of the two highest results.' };
  const pos = clean(n * 0.9); const lo = Math.floor(pos);
  if (Number.isInteger(pos)) return { value: v[pos - 1], method: `${n} samples x 0.9 = ${pos}. Sorted low to high, sample ${pos} is the 90th percentile.` };
  const value = clean(v[lo - 1] + (pos - lo) * (v[lo] - v[lo - 1]));
  return { value, lower: v[lo - 1], upper: v[lo], method: `${n} samples x 0.9 = ${pos}, which falls between samples ${lo} and ${lo + 1}. We took the point ${pos} between them.` };
}

export interface LraaWindow { site: string; end: number; value: number; quarters: number; n: number }
/** Average of all samples at one place over the four calendar quarters ending in quarter `end`. */
export function lraaWindows(rows: { site: string; date: string; value: number }[], year: number): LraaWindow[] {
  const out: LraaWindow[] = [];
  for (const site of [...new Set(rows.map(r => r.site))]) {
    const s = rows.filter(r => r.site === site);
    for (let q = year * 4; q < year * 4 + 4; q++) {
      if (!s.some(r => quarterIndex(r.date) === q)) continue;
      const win = s.filter(r => { const k = quarterIndex(r.date); return k <= q && k > q - 4; });
      out.push({ site, end: q, value: mean(win.map(r => r.value)), quarters: new Set(win.map(r => quarterIndex(r.date))).size, n: win.length });
    }
  }
  return out;
}

/** Compare at the precision the limit is written to (10.4 rounds to 10, so it is not over a limit of 10). */
export function compare(level: number, limit: number, decimals: number): 'within' | 'rounding' | 'above' {
  if (level <= limit) return 'within';
  const k = 10 ** decimals;
  return Math.round(clean(level * k)) / k > limit ? 'above' : 'rounding';
}

const usable = (r: Result) => !r.excluded && !problemWith(r) && !!r.date;
export const OLDEST = (year: number) => `${year - 4}-01-01`;

export function computeFinding(c: Contaminant, all: Result[], year: number): Finding | null {
  const mine = all.filter(r => r.contaminantId === c.id && usable(r) && r.date! >= OLDEST(year) && yearOf(r.date!) <= year);
  if (!mine.length) return null;
  // use the reporting year; if nothing was due that year, the most recent earlier year
  const fromYear = Math.max(...mine.map(r => yearOf(r.date!)));
  let rows = mine.filter(r => yearOf(r.date!) === fromYear);
  const w: string[] = [];
  const u = unitShort[c.ccrUnit] ?? c.ccrUnit;
  const best = (n: number, src: Result[]) => { const r = src.find(x => num(x) === n && !x.nd); return r ? fmt(n, Math.min(3, Math.max(r.sigfigs, 1))) : avg(n); };
  // an average carries one more figure than the lab gave, three at most
  const avgSf = Math.min(3, Math.min(...rows.filter(r => !r.nd).map(r => r.sigfigs), 3) + 1);
  const avg = (n: number) => fmtAvg(Number(n.toPrecision(Math.max(avgSf, String(Math.trunc(n)).length))));
  let level: number | null = null, levelText = '', basisUsed = '', extra: Partial<Finding> = {};
  let rangeRows = rows;

  if (c.basis === 'p90') {
    const h1 = rows.filter(r => +r.date!.slice(5, 7) <= 6), h2 = rows.filter(r => +r.date!.slice(5, 7) > 6);
    if (h1.length >= 5 && h2.length >= 5) {
      const a = percentile90(h1.map(num))!;
      w.push(`Two rounds were sampled in ${fromYear}. January to June: ${fmtAvg(a.value)} ${u}. The report uses the most recent round, July to December.`);
      if (compare(a.value, limitFor(c, h1.map(r => r.date!).sort().at(-1)!)!, c.limitDecimals) === 'above') w.push('The earlier round was above the action level. Say so in the report.');
      rows = h2; rangeRows = h2;
    }
    const p = percentile90(rows.map(num))!;
    level = p.value; levelText = best(level, rows); basisUsed = '90th percentile'; w.push(p.method);
    extra = { smallN: rows.length < 5, interpolated: 'lower' in p && p.lower !== undefined ? { lower: p.lower, upper: p.upper! } : undefined };
  } else if (c.basis === 'lraa') {
    const src = mine.filter(r => yearOf(r.date!) >= fromYear - 1).map(r => ({ site: r.site, date: r.date!, value: num(r) }));
    const wins = lraaWindows(src, fromYear);
    const full = wins.filter(x => x.quarters === 4);
    const singleOnly = rows.every(r => rows.filter(x => x.site === r.site).length === 1) && !full.length;
    const pool = full.length ? full : wins;
    const top = pool.reduce((a, b) => (b.value > a.value ? b : a));
    level = top.value; levelText = singleOnly ? best(level, rows) : avg(level);
    basisUsed = singleOnly ? 'Highest result' : 'Highest yearly average at one place';
    for (const x of wins) w.push(`${x.site}, four quarters ending ${quarterName(x.end)}: ${fmtAvg(x.value)} ${u} (${x.n} sample${x.n > 1 ? 's' : ''}, ${x.quarters} of 4 quarters${x.quarters < 4 && !singleOnly && full.length ? '; not used' : ''}).`);
    const perSite = new Map<string, number>();
    for (const x of pool) perSite.set(x.site, Math.max(perSite.get(x.site) ?? 0, x.value));
    const lim = c.limit.value!;
    extra = {
      lraaAbove: [...perSite].filter(([, v]) => compare(v, lim, c.limitDecimals) === 'above').map(([site, value]) => ({ site, value })),
      windowsIncomplete: !singleOnly && wins.some(x => x.quarters < 4),
    };
  } else if (c.basis === 'raa-system') {
    const src = mine.filter(r => yearOf(r.date!) >= fromYear - 1);
    const months = new Map<string, number[]>();
    for (const r of src) { const k = r.date!.slice(0, 7); months.set(k, [...(months.get(k) ?? []), num(r)]); }
    const monthly = [...months].map(([m, v]) => ({ q: quarterIndex(`${m}-01`), v: mean(v) }));
    const quarters = new Map<number, number>();
    for (const q of new Set(monthly.map(m => m.q))) quarters.set(q, mean(monthly.filter(m => m.q === q).map(m => m.v)));
    const wins: { q: number; v: number; n: number }[] = [];
    for (let q = fromYear * 4; q < fromYear * 4 + 4; q++) if (quarters.has(q)) {
      const qs = [q - 3, q - 2, q - 1, q].filter(k => quarters.has(k));
      wins.push({ q, v: mean(qs.map(k => quarters.get(k)!)), n: qs.length });
    }
    const pool = wins.some(x => x.n === 4) ? wins.filter(x => x.n === 4) : wins;
    const top = pool.reduce((a, b) => (b.v > a.v ? b : a));
    level = top.v; levelText = avg(level); basisUsed = 'Yearly average';
    w.push(`Monthly averages were averaged by quarter, then over ${top.n} quarter${top.n > 1 ? 's' : ''} ending ${quarterName(top.q)}: ${levelText} ${u}.`);
    extra = { windowsIncomplete: top.n < 4 };
  } else if (c.basis === 'ecoli') {
    const pos = rows.filter(r => r.presence === 'present');
    level = pos.length; levelText = String(pos.length); basisUsed = 'Number of positive samples';
    w.push(`${pos.length} of ${rows.length} samples were E. coli positive.`);
  } else {
    // single result, unless one place was sampled in all four quarters
    const sites = [...new Set(rows.map(r => r.site))];
    const quarterly = c.basis === 'single' && !c.acute ? sites.filter(s => new Set(rows.filter(r => r.site === s).map(r => quarterIndex(r.date!))).size >= 4) : [];
    if (quarterly.length && quarterly.length === sites.length) {
      const av = sites.map(s => ({ s, v: mean(rows.filter(r => r.site === s).map(num)) })).sort((a, b) => b.v - a.v);
      level = av[0].v; levelText = avg(level); basisUsed = 'Highest yearly average at one place';
      w.push(...av.map(a => `${a.s}: average of the quarterly results is ${fmtAvg(a.v)} ${u}.`));
    } else {
      level = Math.max(...rows.map(num)); levelText = best(level, rows); basisUsed = c.basis === 'turbidity' ? 'Highest single measurement' : 'Highest result';
      const r = rows.find(x => num(x) === level)!;
      w.push(`Highest of ${rows.length} result${rows.length > 1 ? 's' : ''}: ${r.rawValue} ${r.rawUnit}${r.asNO3 ? ' as NO3' : ''} at ${r.site} = ${levelText} ${u}.`);
    }
  }

  const lows = rangeRows.map(num), low = Math.min(...lows), high = Math.max(...lows);
  const firstDate = rows.map(r => r.date!).sort()[0], lastDate = rows.map(r => r.date!).sort().at(-1)!;
  const limit = limitFor(c, lastDate);
  const allNd = rows.every(r => r.nd) && (level ?? 0) === 0;
  const t = (n: number) => (n === 0 ? 'ND' : best(n, rangeRows));
  let status: Finding['status'];
  if (c.basis === 'ecoli' || c.basis === 'turbidity') status = allNd ? 'nd' : 'judge';
  else if (allNd) status = 'nd';
  else if (limit === null) status = 'no-limit';
  else status = compare(level!, limit, c.limitDecimals);
  if (c.id === 'lead') w.push(`Action level used: ${limit} ppb, because sampling ended ${lastDate}. It drops to 10 ppb on November 1, 2027.`);
  return {
    contaminantId: c.id, basisUsed, level, levelText: allNd && c.basis !== 'ecoli' ? 'ND' : levelText,
    low, high, rangeText: c.basis === 'ecoli' ? '' : rangeRows.length === 1 ? 'One sample' : low === high ? t(low) : `${t(low)} to ${t(high)}`,
    limit, limitText: limit !== null ? `${c.limitDecimals && Number.isInteger(limit) && c.group === 'PFAS' ? limit.toFixed(1) : limit}` : c.limitText ?? '', goalText: c.goal.value === null ? 'None' : String(c.goal.value),
    unit: u, ratio: limit ? clean(level! / limit) : null, status, nSamples: rows.length, nDetects: rows.filter(r => !r.nd).length,
    sites: [...new Set(rows.map(r => r.site))], firstDate, lastDate, fromYear, workings: w, olderThanYear: fromYear < year,
    sitesAboveAL: c.basis === 'p90' && limit !== null ? rows.filter(r => num(r) > limit).length : undefined, ...extra,
  };
}

export function computeAll(p: Pick<Project, 'results' | 'year'>): Finding[] {
  return LIBRARY.map(c => computeFinding(c, p.results, p.year)).filter((f): f is Finding => !!f);
}

/** Does this value look like it was typed in the wrong unit? */
export function unitSuspicion(r: Result): 'high' | 'low' | null {
  const c = byId(r.contaminantId);
  if (!c || r.nd || r.value === null || r.value === 0 || !c.limit.value || c.family !== 'mass') return null;
  const ratio = r.value / c.limit.value;
  if (ratio >= 20) return 'high';
  if (ratio < 0.001) return 'low';
  return null;
}
export { usable };
