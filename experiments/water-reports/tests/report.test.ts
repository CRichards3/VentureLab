import { describe, expect, it } from 'vitest';
import { LIBRARY, byId, limitFor } from '../src/engine/library';
import rule from '../src/engine/rule.json';
import { convert } from '../src/engine/units';
import { MESSY, emptyProject, importInto, loadProject, sampleClean, nextYear, sampleMessy, saveProject } from '../src/engine/project';
import { ackText, checkPwsid, evaluate, isFinal, markFinal } from '../src/engine/checks';
import { checklist, headline, render, standalone } from '../src/engine/report';
import { blanks, isResolved } from '../src/engine/blocks';
import type { Project } from '../src/engine/types';

const has = (p: Project, id: string) => evaluate(p).checks.some(c => c.id === id);
const sev = (p: Project, id: string) => evaluate(p).checks.find(c => c.id === id)?.severity;
const withRows = (rows: string, base = emptyProject()) => importInto(base, 'Site,Analyte,Result,Units,Date\n' + rows).project;
/** do everything a person would have to do, to prove the gate opens only then */
function complete(p: Project): Project {
  const q = structuredClone(p); q.sample = false; q.results.forEach(r => { delete r.demo; }); q.system.pwsid = 'WY1234567';
  const e = evaluate(q);
  for (const b of e.wording) q.official[b.key] = { text: b.text.replace('[INSERT APPLICABLE SAMPLING FREQUENCY]', 'every three months'), basis: b.text, checkedBy: 'LE', checkedOn: '2027-05-01' };
  for (const id of e.valuesToCheck) q.valueChecks[id] = { by: 'LE', on: '2027-05-01' };
  for (const c of e.checks) if (c.severity === 'review') q.acknowledged[c.id] = ackText(c);
  q.attestation = { by: 'Lee Example', on: '2027-05-01', tableCompared: true, stateRules: true };
  return q;
}

describe('library provenance', () => {
  it('covers 25 to 40 regulated contaminants', () => { expect(LIBRARY.length).toBeGreaterThanOrEqual(25); expect(LIBRARY.length).toBeLessThanOrEqual(40); });
  it('every sourced field says where it came from; confirmed ones carry an official URL', () => {
    for (const c of LIBRARY) for (const [k, f] of Object.entries({ limit: c.limit, goal: c.goal, src: c.typicalSource, health: c.health, trad: c.traditionalMgL, note: c.statusNote })) {
      if (!f) continue; expect(['read', 'unverified'], `${c.id}.${k}`).toContain(f.prov.status);
      if (f.prov.status === 'read') expect(f.prov.url, `${c.id}.${k}`).toMatch(/^https:\/\/www\.(ecfr|epa)\.gov\//);
      else expect(f.prov.note, `${c.id}.${k}`).toBeTruthy();
    }
  });
  it('every limit and goal matches the table in the rule', () => {
    const n = (t: string) => Number(t.split('/').at(-1)!.replace(/[^\d.]/g, ''));
    for (const c of LIBRARY) { const r = rule.appendix[c.id as keyof typeof rule.appendix]; expect(r, c.id).toBeTruthy();
      if (c.limit.value !== null) expect(n(r.limit), `${c.id} limit`).toBe(c.limit.value); else expect(['ecoli', 'turbidity']).toContain(c.id);
      if (c.goal.value !== null) expect(n(r.goal), `${c.id} goal`).toBe(c.goal.value); else expect(['N/A', '0'], c.id).toContain(r.goal === '' ? 'N/A' : r.goal);
      expect(c.health.value).toBe(r.health); expect(c.health.value.length).toBeGreaterThan(60); }
  });
  it('the lead limit is the July 2024 one, and the next edition prints 10', () => { expect(rule.appendix.lead.limit).toBe('AL = 15'); expect(rule.appendixNext.lead.limit).toBe('AL = 10'); });
  it('only turbidity still needs its limit looked up', () => expect(LIBRARY.filter(c => [c.limit, c.goal, c.typicalSource, c.health].some(f => f.prov.status === 'unverified')).map(c => c.id)).toEqual(['turbidity']));
  it('mg/L limit x conversion = report-unit limit', () => { for (const c of LIBRARY) if (c.traditionalMgL) expect(convert(c.traditionalMgL.value, 'mg/L', c.ccrUnit), c.id).toBeCloseTo(c.limit.value!, 6); });
  it('every generated block has a CFR section and a reason', () => { for (const p of [sampleClean(), sampleMessy()]) { const r = render(p, undefined, true); for (const id of r.blockOrder) { expect(r.why[id].cite.ref, id).toMatch(/40 CFR 141/); expect(r.why[id].why.length, id).toBeGreaterThan(20); expect(r.body).toContain(`data-why="${id}"`); } } });
});

describe('triggers', () => {
  const key = (rows: string, k: string) => evaluate(withRows(rows)).wording.some(b => b.key === k);
  it('arsenic above 5 and up to 10', () => { expect(key('W,Arsenic,5,ug/L,3/1/26', 'arsenic')).toBe(false); expect(key('W,Arsenic,5.1,ug/L,3/1/26', 'arsenic')).toBe(true); expect(key('W,Arsenic,10,ug/L,3/1/26', 'arsenic')).toBe(true); expect(key('W,Arsenic,11,ug/L,3/1/26', 'arsenic')).toBe(false); expect(key('W,Arsenic,11,ug/L,3/1/26', 'he:arsenic')).toBe(true); });
  it('nitrate above 5', () => { expect(key('W,Nitrate,5.0,mg/L,3/1/26', 'nitrate')).toBe(false); expect(key('W,Nitrate,5.2,mg/L,3/1/26', 'nitrate')).toBe(true); });
  it('lead statement is always there', () => expect(evaluate(emptyProject()).wording.map(b => b.key)).toEqual(expect.arrayContaining(['lead', 'vulnerable', 'definitions', 'general', 'share'])));
  it('fluoride between 2 and 4', () => { expect(has(withRows('W,Fluoride,2.4,mg/L,3/1/26'), 'fluoride')).toBe(true); expect(has(withRows('W,Fluoride,1.9,mg/L,3/1/26'), 'fluoride')).toBe(false); });
  it('lead between the old and new action level', () => { expect(sev(sampleMessy(), 'lead2027')).toBe('review'); expect(has(sampleClean(), 'lead2027')).toBe(false); });
  it('fills the year and level into the arsenic statement and leaves no blank', () => { const p = sampleMessy(); const b = evaluate(p).wording.find(b => b.key === 'arsenic')!; expect(b.text).toMatch(/found in 2026 was 7\.1 ppb/); expect(render(p).body).not.toMatch(/\[NAME OF|\[YEAR|MAX ARSENIC/); });
  it('a report on 2027 uses the later lead statement and says so', () => { const p = emptyProject(2027); const b = evaluate(p).wording.find(b => b.key === 'lead')!; expect(b.text).toMatch(/^Lead can cause serious health effects in people of all ages/); expect(sev(p, 'edition')).toBe('review'); expect(evaluate(emptyProject()).wording.find(b => b.key === 'lead')!.text).toMatch(/especially for pregnant women and young children/); });
  it('finds blanks', () => expect(blanks('a [INSERT X] b [name of system] c [1]')).toHaveLength(2));
  it('the summary wording is only required from the 2026 report', () => { const p = emptyProject(2025); expect(evaluate(p).wording.some(b => b.key === 'share')).toBe(false); expect(has(p, 'year')).toBe(true); });
});

describe('checks', () => {
  it('PWSID', () => { expect(checkPwsid('WY1234567')).toBe('ok'); expect(checkPwsid('wy1234567 ')).toBe('ok'); expect(checkPwsid('084690001')).toBe('ok'); expect(checkPwsid('ZZ0000001')).toBe('sample'); for (const s of ['', 'WY123456', 'QQ1234567', 'WY12345678', '12345']) expect(checkPwsid(s), s).toBe('bad'); });
  it('an over-limit result blocks until explained', () => { const p = withRows('W,Arsenic,14,ug/L,3/1/26'); expect(sev(p, 'over:arsenic')).toBe('block'); p.notViolation.arsenic = 'State says no.'; expect(sev(p, 'over:arsenic')).toBe('info'); });
  it('lead over the action level blocks too', () => expect(sev(withRows(['20', '20', '20', '20', '20'].map((v, i) => `T${i},Lead,${v},ug/L,7/1/26`).join('\n')), 'al:lead')).toBe('block'));
  it('missing unit, unknown name and bad date block', () => { const p = withRows('W,Arsenic,7,,3/1/26\nW,Zorbium,7,ug/L,3/1/26\nW,Barium,1,mg/L,soon'); expect(evaluate(p).checks.filter(c => c.id.startsWith('row:'))).toHaveLength(3); });
  it('1,000x slip offers the fix', () => { const c = evaluate(sampleMessy(false)).checks.find(c => c.id.startsWith('unit:'))!; expect(c.title).toMatch(/Copper at Tap 03: 310 mg\/L/); expect(c.fix!.unit).toBe('µg/L'); });
  it('a skipped month is noticed', () => { const p = sampleMessy(); expect(sev(p, 'gap:coliform')).toBe('info'); p.violations = []; expect(sev(p, 'gap:coliform')).toBe('review'); });
  it('old results are named, not silently dropped', () => expect(evaluate(sampleMessy()).checks.find(c => c.id === 'tooold:alpha')!.detail).toMatch(/overdue/));
  it('said yes to missed tests but gave no entry', () => { const p = sampleMessy(); p.violations = p.violations.filter(v => v.kind !== 'monitoring'); expect(sev(p, 'q:missed')).toBe('block'); });
  it('empty project lists what is missing', () => { const ids = evaluate(emptyProject()).checks.map(c => c.id); expect(ids).toEqual(expect.arrayContaining(['pwsid', 'missing:name', 'missing:translation', 'missing:sources', 'missing:population', 'no-results', 'q:missed', 'attest', 'word:lead'])); });
});

describe('final status', () => {
  it('sample data can never be final', () => { const p = complete(sampleClean()); p.sample = true; markFinal(p); expect(isFinal(p)).toBe(false); });
  it('opens when everything is done, and only then', () => { const p = complete(sampleClean()); markFinal(p); expect(evaluate(p).openBlocks).toEqual([]); expect(isFinal(p)).toBe(true); const h = standalone(p); expect(h).not.toMatch(/To do:|Draft\. Not checked|DRAFT/); });
  it.each<[string, (p: Project) => void]>([
    ['one required text not checked', p => { delete p.official.lead; }],
    ['fixed wording altered', p => { p.official.vulnerable.text += ' Our water is great.'; }],
    ['a blank left in flexible wording', p => { p.official.lead.text += ' [INSERT NAME]'; }],
    ['the standard text changed since it was checked', p => { p.official.lead.basis = 'older text'; }],
    ['wording with no name against it', p => { p.official.lead.checkedBy = ' '; }],
    ['an unverified limit not checked', p => { p.results = importInto(p, 'Site,Analyte,Result,Units,Date\nPlant,Turbidity,0.2,NTU,3/1/26').project.results; }],
    ['no sign-off', p => { p.attestation.stateRules = false; }],
    ['a contact phone removed', p => { p.system.phone = ''; }],
    ['a question unanswered', p => { p.questions.crypto.answer = ''; }],
    ['a new over-limit result', p => { p.results = withRows('W,Arsenic,14,ug/L,3/1/26', p).results; }],
    ['an unusable lab row', p => { p.results = withRows('W,Arsenic,14,,3/1/26', p).results; }],
    ['a fictional water system number', p => { p.system.pwsid = 'ZZ0000009'; }],
  ])('goes back to draft: %s', (_n, brk) => { const p = complete(sampleClean()); markFinal(p); expect(isFinal(p)).toBe(true); brk(p); expect(isFinal(p)).toBe(false); expect(standalone(p)).toContain('Draft. Not checked or approved'); });
  it('the harder sample can also be completed', () => { const p = complete(sampleMessy()); markFinal(p); expect(evaluate(p).openBlocks).toEqual([]); expect(isFinal(p)).toBe(true); });
  it('unresolved review items hold it back', () => { const p = complete(sampleMessy()); markFinal(p); delete p.acknowledged.lead2027; expect(isFinal(p)).toBe(false); });
});

describe('staleness', () => {
  it('any change after sign-off, even a harmless one, goes back to draft', () => { const p = complete(sampleClean()); markFinal(p); p.results.find(r => r.contaminantId === 'barium')!.site = 'Well 2'; expect(evaluate(p).canFinalise).toBe(true); expect(isFinal(p)).toBe(false); });
  it('a final project is still final after save and load', () => { const p = complete(sampleMessy()); markFinal(p); expect(isFinal(loadProject(saveProject(p)))).toBe(true); });
  it('an acknowledgement does not cover a different number', () => { const p = withRows('W,Nitrate,10.4,mg/L,3/1/26'); const c = evaluate(p).checks.find(c => c.id === 'round:nitrate')!; p.acknowledged[c.id] = ackText(c); expect(evaluate(p).openReviews.some(c => c.id === 'round:nitrate')).toBe(false); const q = withRows('W,Nitrate,10.3,mg/L,3/1/26'); q.acknowledged = p.acknowledged; expect(evaluate(q).openReviews.some(c => c.id === 'round:nitrate')).toBe(true); });
  it('next year keeps results and wording but asks everything again', () => { const p = complete(sampleMessy()); markFinal(p); const n = nextYear(p); expect(n.year).toBe(2027); expect(n.results).toHaveLength(p.results.length); expect(n.violations).toEqual([]); expect(isFinal(n)).toBe(false); expect(evaluate(n).checks.some(c => c.id === 'word:lead')).toBe(true); expect(n.official.lead.text).toBe(p.official.lead.text); expect(n.attestation.by).toBe(''); });
});

describe('the report', () => {
  it('says the true thing first', () => {
    const t = (p: Project) => { const h = headline(p, evaluate(p).findings); return (h.main + ' ' + h.also).replace(/<[^>]+>/g, ''); };
    expect(t(sampleMessy())).toBe('One result was above the federal limit: total trihalomethanes. We have results for 15 substances. Twelve were found in the water. We also missed one required test.');
    expect(t(sampleClean())).toMatch(/^Everything we found was within federal limits\./);
    expect(t(withRows('W,Arsenic,7,,3/1/26\nW,Barium,1,mg/L,3/1/26'))).toMatch(/^Not ready: 1 lab result/);
    const p = sampleClean(); p.violations = [{ id: 'x', kind: 'treatment', contaminantId: null, title: 't', start: '2026-01-01', end: '', whatHappened: 'a', whatWeDid: 'b' }]; expect(t(p)).toMatch(/^We did not meet every drinking water rule/);
    expect(t(emptyProject())).toMatch(/No results/);
  });
  it('never claims the water is safe', () => { for (const p of [sampleClean(), sampleMessy()]) expect(render(p).body.replace(/<[^>]+>/g, ' ')).not.toMatch(/\b(is|was) safe\b|safe to drink/i); });
  it('messy sample shows the right numbers', () => { const b = render(sampleMessy()).body.replace(/<[^>]+>/g, '|'); expect(b).toMatch(/Arsenic\|.*?7\.1/s); expect(b).toMatch(/84\|.*?44 to 102/s); expect(b).toContain('11.2'); expect(b).toContain('1 of 10'); expect(b).toContain('Sep'); });
  it('is one self-contained file with summary first, a title and a language', () => { const h = standalone(sampleMessy(), 'data:font/woff2;base64,AA'); expect(h).toMatch(/<html lang="en">/); expect(h).not.toMatch(/<script|<link|src="http/); expect(h.indexOf('class="summary"')).toBeLessThan(h.indexOf('<table')); expect(h).toContain('counter(page)'); expect((h.match(/<h1/g) ?? [])).toHaveLength(1); });
  it('escapes everything typed or pasted', () => { const p = withRows('W,Arsenic,14,ug/L,3/1/26'); const x = '"><img src=x onerror=alert(1)></style><script>'; p.system.name = x; p.system.pwsid = x; p.system.meetings = x; p.system.sources[0].name = x; p.notViolation.arsenic = x; p.violations = [{ id: 'a', kind: 'mcl', contaminantId: 'arsenic', title: x, start: x, end: x, whatHappened: x, whatWeDid: x }]; p.official.lead = { text: x, checkedBy: x, checkedOn: x }; p.results.forEach(r => { r.site = x; }); for (const h of [standalone(p), checklist(p)]) { expect(h).not.toMatch(/<img|<script/); expect(h.match(/<\/style>/g)).toHaveLength(1); } });
  it('unresolved wording is marked in the draft', () => { const p = sampleClean(); const e = evaluate(p); expect((render(p, e).body.match(/class="todo"/g) ?? []).length).toBe(e.wording.filter(b => !isResolved(p, b)).length); });
  it('checklist: draft, 10-day certification, waiver only under 10,000', () => { const p = sampleClean(); const h = checklist(p); expect(h).toContain('Not an official form'); expect(h).toContain('July 11, 2027'); expect(h).toContain('waiver'); p.system.population = 12000; expect(checklist(p)).not.toContain('waiver from mailing'); expect(checklist(p)).toContain('December 31, 2027'); });
});

describe('save and load', () => {
  it('round trips', () => { const p = sampleMessy(); const q = loadProject(saveProject(p)); expect(q).toEqual(JSON.parse(JSON.stringify(p))); expect(standalone(q)).toBe(standalone(p)); });
  it('rejects other files with a plain message', () => { for (const s of ['', 'x', '{}', '[]', 'null', '{"format":"plainwater-project","version":9}', '{"format":"plainwater-project","version":1}']) expect(() => loadProject(s)).toThrow(/project/); });
  it('fills in fields missing from a partial file', () => expect(() => render(loadProject('{"format":"plainwater-project","version":1,"year":2026,"results":[],"violations":[]}'))).not.toThrow());
  it('lead limit helper is used by findings', () => expect(limitFor(byId('lead')!, '2026-07-15')).toBe(15));
});
describe('sample rows in a real project', () => {
  it('hold it at draft until they are removed', () => { const p = importInto(emptyProject(), MESSY).project; expect(evaluate(p).checks.some(c => c.id === 'sample')).toBe(true); expect(standalone(p)).toContain('These results are invented'); p.results = []; expect(evaluate(p).checks.some(c => c.id === 'sample')).toBe(false); });
});
