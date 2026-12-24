import { describe, expect, it, test } from 'vitest';
import { convert, fmt, fmtAvg, parseUnit, sigfigsOf } from '../src/engine/units';
import { dedupe, guessMapping, importText, parseDate, parseTable, parseValue, problemWith, toResult } from '../src/engine/parse';
import { matchName, LIBRARY } from '../src/engine/library';
import { MESSY, CLEAN } from '../src/engine/project';

describe('units', () => {
  test.each([['mg/L', 'mg/L'], ['MG/L', 'mg/L'], ['ppm', 'mg/L'], ['ug/L', 'µg/L'], ['µg/L', 'µg/L'], ['μg/L', 'µg/L'], ['mcg/L', 'µg/L'], ['ppb', 'µg/L'], ['ng/l', 'ng/L'], ['ppt', 'ng/L'], ['pCi/L', 'pCi/L'], ['PCI/L', 'pCi/L'], ['NTU', 'NTU'], ['P/A', 'P/A'], ['bananas', 'other']])('%s -> %s', (a, b) => expect(parseUnit(a).unit).toBe(b));
  it('blank unit is null, never a guess', () => expect(parseUnit('  ').unit).toBeNull());
  it('spots "as NO3" and "as N"', () => { expect(parseUnit('mg/L as NO3')).toEqual({ unit: 'mg/L', as: 'NO3' }); expect(parseUnit('mg/L (as N)')).toEqual({ unit: 'mg/L', as: 'N' }); });
  test.each([[0.0071, 'mg/L', 'µg/L', 7.1], [7.1, 'µg/L', 'mg/L', 0.0071], [0.0021, 'µg/L', 'ng/L', 2.1], [0.000004, 'mg/L', 'ng/L', 4], [81, 'µg/L', 'mg/L', 0.081], [310, 'µg/L', 'mg/L', 0.31], [5, 'pCi/L', 'pCi/L', 5]] as const)('%d %s -> %s = %d', (v, a, b, r) => expect(convert(v, a, b)).toBe(r));
  it('refuses to convert radioactivity to mass', () => expect(convert(5, 'pCi/L', 'µg/L')).toBeNull());
  it('round trips every mass pair', () => { for (const v of [0.0001, 0.3, 7.77, 1234]) for (const a of ['mg/L', 'µg/L', 'ng/L'] as const) for (const b of ['mg/L', 'µg/L', 'ng/L'] as const) expect(convert(convert(v, a, b)!, b, a)).toBeCloseTo(v, 10); });
  it('keeps the lab’s figures', () => { expect(sigfigsOf('0.0070')).toBe(2); expect(sigfigsOf('1,300')).toBe(2); expect(fmt(7, 2)).toBe('7.0'); expect(fmt(0.081, 2)).toBe('0.081'); expect(fmt(102, 2)).toBe('102'); expect(fmtAvg(84)).toBe('84'); expect(fmtAvg(82.75)).toBe('82.8'); });
});

describe('result text', () => {
  test.each(['ND', 'nd', 'N.D.', 'Non-Detect', 'Not Detected', 'BDL', 'BQL', '<MRL', '< RL', 'Below detection limit'])('%s is a non-detect with no number', s => expect(parseValue(s)).toMatchObject({ ok: true, nd: true, num: null }));
  it('<0.5 is a non-detect that keeps its limit', () => expect(parseValue('<0.5')).toMatchObject({ nd: true, num: 0.5 }));
  it('< 1.0 with a space', () => expect(parseValue('< 1.0')).toMatchObject({ nd: true, num: 1 }));
  it('U flag means not detected, J means estimated', () => { expect(parseValue('0.5 U').nd).toBe(true); expect(parseValue('0.5', 'U').nd).toBe(true); expect(parseValue('0.0021 J')).toMatchObject({ nd: false, estimated: true, num: 0.0021 }); });
  it('thousands commas and exponents', () => { expect(parseValue('1,300').num).toBe(1300); expect(parseValue('2.1E-3').num).toBeCloseTo(0.0021); });
  it('unit stuck to the number', () => expect(parseValue('7.1 ug/L')).toMatchObject({ num: 7.1, inlineUnit: 'ug/L' }));
  it('presence words', () => { expect(parseValue('Absent').presence).toBe('absent'); expect(parseValue('POSITIVE').presence).toBe('present'); });
  test.each(['', 'see note', '7..1', '12/3', '1,30'])('"%s" is not read as a number', s => expect(parseValue(s).ok).toBe(false));
});

describe('dates', () => {
  test.each([['3/17/26', '2026-03-17'], ['03-17-2026', '2026-03-17'], ['2026-03-17', '2026-03-17'], ['17-Mar-26', '2026-03-17'], ['Mar 17, 2026', '2026-03-17'], ['3/17/2026 10:45 AM', '2026-03-17'], ['46098', '2026-03-17']])('%s', (a, b) => expect(parseDate(a)).toBe(b));
  test.each(['13/45/26', '2026-02-30', 'spring', ''])('"%s" is rejected', a => expect(parseDate(a)).toBeNull());
});

describe('names', () => {
  it('no alias points at two contaminants', () => { const seen = new Map<string, string>(); for (const c of LIBRARY) for (const a of c.aliases) { expect(seen.get(a) ?? c.id, a).toBe(c.id); seen.set(a, c.id); } });
  it('every alias resolves to its own entry', () => { for (const c of LIBRARY) for (const a of [...c.aliases, c.name]) expect(matchName(a), a).toBe(c.id); });
  test.each([['Arsenic, Total', 'arsenic'], ['ARSENIC (ug/L)', 'arsenic'], ['Lead, 1st draw', 'lead'], ['Nitrate (as NO3)', 'nitrate'], ['Radium-228', 'part:radium-228'], ['Unobtainium', null]])('%s', (a, b) => expect(matchName(a)).toBe(b));
});

describe('import', () => {
  it('finds the heading row under a lab preamble and maps odd headings', () => { const t = parseTable(MESSY); expect(t.hasHeader).toBe(true); expect(guessMapping(t)).toEqual(['site', 'name', 'result', 'unit', 'date', 'limitOfDetection']); expect(t.skipped.map(s => s.text).join()).toContain('Example Analytical'); });
  it('sniffs columns when headings mean nothing', () => { const o = importText('Where,What,Reading,In,When' + '\nWell 1,Arsenic,7.1,ug/L,3/17/26\nWell 1,Barium,81,ug/L,3/17/26'); expect(o.results).toHaveLength(2); expect(o.results[1].value).toBe(0.081); });
  it('quoted commas, semicolons, tabs and pipes', () => { for (const d of [',', ';', '\t', '|']) { const o = importText(['Site', 'Analyte', 'Result', 'Units', 'Date'].join(d) + '\n' + ['W1', '"Arsenic, Total"', '7.1', 'ug/L', '3/17/26'].join(d)); expect(o.results[0]).toMatchObject({ contaminantId: 'arsenic', value: 7.1 }); } });
  it('prefers a location column over a lab sample id', () => expect(guessMapping(parseTable('Sample ID,Location,Analyte,Result,Units,Date\n9,W1,Lead,1,ug/L,1/2/26'))).toEqual(['ignore', 'site', 'name', 'result', 'unit', 'date']));
  it('drops a repeat even when the unit differs, and reports it', () => { const o = importText(MESSY); expect(o.duplicates).toHaveLength(1); expect(o.duplicates[0].dropped.rawValue).toBe('7.1'); });
  it('keeps same-day results that disagree', () => { const a = toResult({ name: 'Lead', result: '1', unit: 'ppb', date: '1/2/26', site: 'T1' }), b = toResult({ name: 'Lead', result: '2', unit: 'ppb', date: '1/2/26', site: 'T1' }); expect(dedupe([a, b]).kept).toHaveLength(2); });
  it('adds radium parts and says so', () => { const o = importText(MESSY); expect(o.computed).toHaveLength(1); expect(o.computed[0]).toMatchObject({ contaminantId: 'radium', value: 1.7 }); });
  it('will not add up an incomplete set of THMs', () => { const o = importText('Site,Analyte,Result,Units,Date\nD1,Chloroform,20,ug/L,1/2/26\nD1,Bromoform,2,ug/L,1/2/26'); expect(o.computed).toHaveLength(0); expect(o.partial[0].missing).toEqual(['bromodichloromethane', 'dibromochloromethane']); });
  it('converts nitrate as NO3 to nitrogen', () => expect(toResult({ name: 'Nitrate (as NO3)', result: '10.4', unit: 'mg/L', date: '1/2/26', site: 'W' }).value).toBeCloseTo(2.349, 3));
  it('leaves nitrate as N alone', () => expect(toResult({ name: 'Nitrate as N', result: '10.4', unit: 'mg/L', date: '1/2/26', site: 'W' }).value).toBe(10.4));
  it('rows it cannot use are kept with a reason', () => {
    const mk = (o: object) => problemWith(toResult({ name: 'Arsenic', result: '7', unit: 'ug/L', date: '1/2/26', site: 'W', ...o }));
    expect(mk({})).toBeNull(); expect(mk({ unit: '' })).toMatch(/No unit/); expect(mk({ date: '' })).toMatch(/date/); expect(mk({ result: 'see note' })).toMatch(/number/); expect(mk({ name: 'Zorbium' })).toMatch(/recognize/);
    expect(mk({ name: 'Uranium', unit: 'pCi/L' })).toMatch(/cannot be converted/); expect(mk({ unit: 'grains' })).toMatch(/not recognized/); expect(mk({ result: 'ND', unit: '' })).toBeNull();
  });
  it('clean fixture has no problem rows', () => { const o = importText(CLEAN); expect(o.results.filter(problemWith)).toEqual([]); expect(o.results).toHaveLength(48); });
  it('empty and junk input do not throw', () => { for (const s of ['', '\n\n', 'hello', '<script>alert(1)</script>', ',,,,\n,,,,']) expect(importText(s).results.length).toBeLessThan(3); });
});
