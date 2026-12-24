import { describe, expect, it, test } from 'vitest';
import { compare, computeFinding, lraaWindows, percentile90, unitSuspicion } from '../src/engine/calc';
import { byId, limitFor } from '../src/engine/library';
import { toResult } from '../src/engine/parse';
const R = (name: string, result: string, unit: string, date: string, site = 'W1') => toResult({ name, result, unit, date, site });
const F = (id: string, rows: ReturnType<typeof R>[], year = 2026) => computeFinding(byId(id)!, rows, year);

describe('90th percentile (141.80(c))', () => {
  it('five samples: average of the two highest', () => expect(percentile90([1, 9, 3, 11, 5])!.value).toBe(10));
  it('fewer than five: the highest', () => { for (const a of [[7], [7, 2], [1, 7, 2], [1, 2, 7, 3]]) expect(percentile90(a)!.value).toBe(7); });
  it('ten samples: the ninth', () => expect(percentile90([10, 1, 9, 2, 8, 3, 7, 4, 6, 5])!.value).toBe(9));
  it('twenty samples: the eighteenth', () => expect(percentile90(Array.from({ length: 20 }, (_, i) => i + 1))!.value).toBe(18));
  it('six samples: between the fifth and sixth, both returned', () => { const p = percentile90([1, 2, 3, 4, 10, 20])!; expect(p.value).toBeCloseTo(14); expect(p).toMatchObject({ lower: 10, upper: 20 }); });
  it('nothing in, nothing out', () => expect(percentile90([])).toBeNull());
  it('order does not matter and the input is not changed', () => { const a = [5, 1, 4]; percentile90(a); expect(a).toEqual([5, 1, 4]); });
  it('non-detects count as zero in the ranking', () => { const f = F('lead', ['ND', '<1', '<1', '4', '6'].map((v, i) => R('Lead', v, 'ug/L', '7/1/26', `T${i}`)))!; expect(f.level).toBe(5); expect(f.rangeText).toBe('ND to 6'); });
  it('counts homes above the action level', () => { const f = F('lead', ['2', '3', '16', '20', '1'].map((v, i) => R('Lead', v, 'ug/L', '7/1/26', `T${i}`)))!; expect(f.sitesAboveAL).toBe(2); expect(f.level).toBe(18); expect(f.status).toBe('above'); });
  it('uses the most recent of two rounds and mentions the other', () => { const mk = (v: number, d: string) => Array.from({ length: 5 }, (_, i) => R('Lead', String(v), 'ug/L', d, `T${i}`)); const f = F('lead', [...mk(20, '3/1/26'), ...mk(5, '9/1/26')])!; expect(f.level).toBe(5); expect(f.workings.join()).toMatch(/January to June: 20/); expect(f.nSamples).toBe(5); });
});

describe('locational running annual average', () => {
  const rows = [['2025-05-13', 68], ['2025-08-12', 88], ['2025-11-11', 74], ['2026-02-10', 71], ['2026-05-12', 84], ['2026-08-11', 102], ['2026-11-10', 79]].map(([date, value]) => ({ site: 'B', date: date as string, value: value as number }));
  it('four windows, each over four quarters', () => { const w = lraaWindows(rows, 2026); expect(w.map(x => x.value)).toEqual([75.25, 79.25, 82.75, 84]); expect(w.every(x => x.quarters === 4)).toBe(true); });
  it('sites are never mixed', () => { const w = lraaWindows([...rows, { site: 'A', date: '2026-08-11', value: 0 }], 2026); expect(w.filter(x => x.site === 'B').at(-1)!.value).toBe(84); });
  it('level is the highest window, range is this year only', () => { const f = F('tthm', rows.map(r => R('TTHM', String(r.value), 'ug/L', r.date, 'B')))!; expect(f.level).toBe(84); expect(f.low).toBe(71); expect(f.high).toBe(102); expect(f.status).toBe('above'); });
  it('a high single quarter does not make an exceedance by itself', () => { const f = F('tthm', ['60', '60', '102', '60'].map((v, i) => R('TTHM', v, 'ug/L', `2026-${['02', '05', '08', '11'][i]}-10`, 'B')))!; expect(f.level).toBe(70.5); expect(f.status).toBe('within'); });
  it('short windows are not used when a full one exists, and are flagged', () => { const f = F('tthm', ['200', '10', '10', '10'].map((v, i) => R('TTHM', v, 'ug/L', `2026-${['02', '05', '08', '11'][i]}-10`, 'B')))!; expect(f.level).toBe(57.5); expect(f.windowsIncomplete).toBe(true); });
  it('one sample a year is reported as is', () => { const f = F('haa5', [R('HAA5', '4.2', 'ug/L', '8/11/26')])!; expect(f.levelText).toBe('4.2'); expect(f.basisUsed).toBe('Highest result'); expect(f.windowsIncomplete).toBe(false); });
  it('non-detects count as zero', () => { const f = F('tthm', ['<0.5', '10', '<0.5', '10'].map((v, i) => R('TTHM', v, 'ug/L', `2026-${['02', '05', '08', '11'][i]}-10`, 'B')))!; expect(f.level).toBe(5); });
  it('lists every place above the limit', () => { const mk = (s: string, v: number) => ['02', '05', '08', '11'].map(m => R('TTHM', String(v), 'ug/L', `2026-${m}-10`, s)); const f = F('tthm', [...mk('A', 90), ...mk('B', 95), ...mk('C', 20)])!; expect(f.lraaAbove).toEqual([{ site: 'A', value: 90 }, { site: 'B', value: 95 }]); });
});

describe('other levels', () => {
  it('highest single result across places, in report units', () => { const f = F('arsenic', [R('Arsenic', '0.0071', 'mg/L', '3/1/26', 'A'), R('Arsenic', '3', 'ug/L', '3/1/26', 'B')])!; expect(f.levelText).toBe('7.1'); expect(f.rangeText).toBe('3 to 7.1'); });
  it('four quarters at a place use the average; nitrate never does', () => { const q = (n: string) => ['2', '4', '6', '12'].map((v, i) => R(n, v, n === 'Nitrate' ? 'mg/L' : 'ug/L', `2026-${['02', '05', '08', '11'][i]}-10`)); expect(F('arsenic', q('Arsenic'))!.level).toBe(6); expect(F('nitrate', q('Nitrate'))!.level).toBe(12); });
  it('chlorine is a yearly average with a range of single readings', () => { const f = F('chlorine', Array.from({ length: 12 }, (_, i) => R('Free chlorine', i < 6 ? '1.0' : '0.5', 'mg/L', `2026-${String(i + 1).padStart(2, '0')}-10`)))!; expect(f.level).toBe(0.75); expect(f.rangeText).toBe('0.5 to 1.0'); });
  it('all non-detects give ND', () => { const f = F('arsenic', [R('Arsenic', '<1', 'ug/L', '3/1/26')])!; expect(f.status).toBe('nd'); expect(f.levelText).toBe('ND'); });
  it('uses the newest earlier year, up to five years back', () => { expect(F('alpha', [R('Gross alpha', '4', 'pCi/L', '6/1/2022')])!.olderThanYear).toBe(true); expect(F('alpha', [R('Gross alpha', '4', 'pCi/L', '6/1/2021')])).toBeNull(); });
  it('ignores results after the reporting year', () => expect(F('alpha', [R('Gross alpha', '4', 'pCi/L', '1/2/2027')])).toBeNull());
  it('counts E. coli positives', () => { const f = F('ecoli', [R('E. coli', 'Present', '', '3/1/26'), R('E. coli', 'Absent', '', '4/1/26')])!; expect(f.level).toBe(1); expect(f.status).toBe('judge'); });
  test.each([[10, 10, 0, 'within'], [10.4, 10, 0, 'rounding'], [10.5, 10, 0, 'above'], [4.04, 4, 1, 'rounding'], [4.05, 4, 1, 'above'], [1.34, 1.3, 1, 'rounding'], [1.36, 1.3, 1, 'above']] as const)('%d against %d -> %s', (l, m, d, s) => expect(compare(l, m, d)).toBe(s));
  it('lead action level follows the sampling date', () => { const c = byId('lead')!; expect(limitFor(c, '2027-10-31')).toBe(15); expect(limitFor(c, '2027-11-01')).toBe(10); });
  it('flags values that look 1,000 times off, both ways', () => { expect(unitSuspicion(R('Copper', '310', 'mg/L', '1/1/26'))).toBe('high'); expect(unitSuspicion(R('Arsenic', '0.0071', 'ug/L', '1/1/26'))).toBe('low'); expect(unitSuspicion(R('Arsenic', '7.1', 'ug/L', '1/1/26'))).toBeNull(); expect(unitSuspicion(R('Arsenic', '<0.001', 'ug/L', '1/1/26'))).toBeNull(); });
});
