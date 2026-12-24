import type { Finding, Project, Result } from './types';
import { byId, LIBRARY, URLS } from './library';
import { computeAll, OLDEST, unitSuspicion, yearOf, compare } from './calc';
import { combineParts, problemWith } from './parse';
import { blanks, CITES, isAltered, isResolved, isStale, wordingText, openQuestions, wordingBlocks, type Cite, type WordingBlock } from './blocks';
import { fmtAvg, unitShort } from './units';
import { listText, monthName } from './html';

/**
 * block  - must be fixed before the report can be marked final
 * review - a person has to look and tick it off
 * info   - something the tool did, listed so nothing happens silently
 */
export type Severity = 'block' | 'review' | 'info';
export type Step = 'system' | 'results' | 'events' | 'wording' | 'checks' | 'report';
export interface Check { id: string; severity: Severity; title: string; detail: string; step: Step; cite?: Cite; rowId?: string; fix?: { label: string; rowId: string; unit: 'mg/L' | 'µg/L' | 'ng/L' }; contaminantId?: string; todo?: 'wording' | 'value' }

export const STATES = 'AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC PR VI GU AS MP NN'.split(' ');
export function checkPwsid(id: string): 'ok' | 'sample' | 'bad' {
  const s = id.trim().toUpperCase();
  if (/^ZZ\d{7}$/.test(s)) return 'sample';
  if (/^[A-Z]{2}\d{7}$/.test(s) && STATES.includes(s.slice(0, 2))) return 'ok';
  if (/^(0[1-9]|10)\d{7}$/.test(s)) return 'ok'; // tribal systems use the EPA region number
  return 'bad';
}

/** Sample systems, and real ones that still hold rows from the built-in sample paste. */
export const isSample = (p: Project) => p.sample || p.results.some(r => r.demo && !r.excluded);

const nm = (id: string | null) => byId(id)?.name ?? id ?? 'This item';

export const ackText = (c: Check) => `${c.title} ${c.detail}`;
export interface Evaluation { findings: Finding[]; wording: WordingBlock[]; checks: Check[]; openBlocks: Check[]; openReviews: Check[]; canFinalise: boolean; valuesToCheck: string[] }

/** Contaminants whose limit or goal in this report came from general knowledge only. */
export function unverifiedLimits(findings: Finding[]) {
  return findings.filter(f => f.status !== 'nd').filter(f => { const c = byId(f.contaminantId)!; return c.limit.prov.status === 'unverified' || c.goal.prov.status === 'unverified' || c.typicalSource.prov.status === 'unverified'; }).map(f => f.contaminantId);
}

export function evaluate(p: Project): Evaluation {
  const findings = computeAll(p); const wording = wordingBlocks(p, findings);
  const checks: Check[] = []; const add = (c: Check) => checks.push(c);
  const s = p.system; const live = p.results.filter(r => !r.excluded);

  // --- system details
  const pw = checkPwsid(s.pwsid);
  if (pw === 'bad') add({ id: 'pwsid', severity: 'block', step: 'system', title: s.pwsid ? `“${s.pwsid}” is not a valid water system number` : 'Add your water system number (PWSID)', detail: 'It is two letters for the state followed by seven digits, such as the number on your state letters. Tribal systems use a two-digit EPA region in place of the letters.' });
  if (pw === 'sample' || p.sample) add({ id: 'sample', severity: 'block', step: 'system', title: 'This is sample data', detail: 'Numbers starting ZZ are invented. A sample report can be printed as a draft but never marked final.' });
  else if (isSample(p)) add({ id: 'sample', severity: 'block', step: 'results', title: 'The sample results are still in this report', detail: 'They are invented. Remove them before you add your own.' });
  const need: [keyof typeof s, string][] = [['name', 'the system name'], ['contactName', 'a contact name'], ['phone', 'a phone number'], ['meetings', 'how the public can take part, such as meeting dates'], ['paperCopy', 'how to ask for a paper copy'], ['translation', 'how to get help in another language'], ['assessment', 'where to see the source water assessment'], ['serviceLines', 'how to see the service line inventory'], ['leadEfforts', 'what you do to keep lead out of the water']];
  const missing = need.filter(([k]) => !String(s[k] ?? '').trim());
  for (const [k, label] of missing) add({ id: `missing:${k}`, severity: 'block', step: 'system', title: `Add ${label}`, detail: ['paperCopy', 'translation', 'contactName', 'phone'].includes(k) ? 'The summary at the front of the report needs it.' : 'The full report needs it.', cite: ['paperCopy', 'translation', 'contactName', 'phone'].includes(k) ? CITES.summary : k === 'assessment' ? CITES.source : CITES.general });
  if (!s.sources.some(x => x.name.trim())) add({ id: 'missing:sources', severity: 'block', step: 'system', title: 'Add at least one water source', detail: 'The report has to say where the water comes from.', cite: CITES.source });
  if (!s.population) add({ id: 'missing:population', severity: 'block', step: 'system', title: 'Add the number of people served', detail: 'It decides how the report may be delivered.', cite: CITES.delivery });
  else if (s.population >= 10000) add({ id: 'population', severity: 'review', step: 'system', title: 'This system serves 10,000 people or more', detail: 'From 2027 systems this size must deliver twice a year, and the second delivery has its own rules. Plainwater only drafts the first.', cite: CITES.delivery });
  if (p.year < 2026) add({ id: 'year', severity: 'info', step: 'system', title: `The ${p.year} report falls under the older rule`, detail: 'The revised rule applies to reports due from July 1, 2027, which cover 2026. The front summary is good practice for earlier years, not a federal requirement.', cite: CITES.summary });
  if (p.year >= 2027) add({ id: 'edition', severity: 'review', step: 'system', title: `A report on ${p.year} follows a later edition of the rule`, detail: 'From November 1, 2027 reports follow the July 1, 2025 edition. Plainwater uses its lead wording, but was built around the 2024 edition. Still to add by hand: how to see your lead tap results, the service line replacement plan if you need one, and the statement about lead testing in schools and child care. The table for lead prints an action level of 10.', cite: { ref: '40 CFR 141.152 and 141.153(h)(8)', url: URLS.subpartONext, status: 'read' } });

  // --- results: rows that need a person
  if (!live.length) add({ id: 'no-results', severity: 'block', step: 'results', title: 'Add your lab results', detail: 'Paste them from the lab spreadsheet, or type them in.' });
  for (const r of live) {
    const why = problemWith(r);
    if (why) add({ id: `row:${r.id}`, severity: 'block', step: 'results', rowId: r.id, title: `${r.rawName || 'Unnamed row'}, ${r.site}: ${r.rawValue || 'blank'} ${r.rawUnit}`, detail: `${why} Fix the row or leave it out.` });
    else {
      const sus = unitSuspicion(r); const c = byId(r.contaminantId);
      if (sus && c) {
        const down = { 'mg/L': 'µg/L', 'µg/L': 'ng/L' } as const, up = { 'ng/L': 'µg/L', 'µg/L': 'mg/L' } as const;
        const unit = sus === 'high' ? down[r.unit as 'mg/L'] : up[r.unit as 'ng/L'];
        add({ id: `unit:${r.id}`, severity: 'review', step: 'results', rowId: r.id, contaminantId: c.id, title: `${c.name} at ${r.site}: ${r.rawValue} ${r.rawUnit} looks about 1,000 times too ${sus}`, detail: `The limit is ${c.limit.value} ${unitShort[c.ccrUnit]}. Check the lab sheet${unit ? `; it may say ${unit}` : ''}.`, fix: unit ? { label: `Change to ${unit}`, rowId: r.id, unit } : undefined });
      }
      if (yearOf(r.date!) > p.year) add({ id: `future:${r.id}`, severity: 'review', step: 'results', rowId: r.id, title: `${r.rawName} was sampled in ${yearOf(r.date!)}`, detail: `That is after the ${p.year} reporting year, so it is not in the report.` });
      if (r.estimated) add({ id: `est:${r.id}`, severity: 'review', step: 'results', rowId: r.id, title: `${r.rawName} at ${r.site} is marked J (estimated)`, detail: 'The lab found it but below the level it can measure reliably. Ask your state whether to report it.' });
    }
  }
  const old = live.filter(r => !problemWith(r) && r.date! < OLDEST(p.year) && byId(r.contaminantId));
  for (const id of new Set(old.map(r => r.contaminantId!))) {
    const only = !findings.some(f => f.contaminantId === id);
    add({ id: `tooold:${id}`, severity: 'review', step: 'results', title: `${nm(id)}: results from ${listText([...new Set(old.filter(r => r.contaminantId === id).map(r => r.date!.slice(0, 4)))].sort())} were left out`, detail: `They are more than five years old for a ${p.year} report.${only ? ' There is no newer result, so check whether a test is overdue.' : ''}`, cite: CITES.older });
  }
  const conv = live.filter(r => r.asNO3 && r.value !== null);
  if (conv.length) add({ id: 'no3', severity: 'info', step: 'results', title: 'Nitrate was reported as NO3 and converted', detail: `The limit of 10 is for nitrate measured as nitrogen. ${conv[0].rawValue} as NO3 is ${Number(conv[0].value!.toPrecision(3))} as nitrogen.`, cite: CITES.table });
  // same place and day, different numbers
  const seen = new Map<string, Result[]>();
  for (const r of live) if (r.contaminantId && r.date && !r.contaminantId.startsWith('part:') && r.contaminantId !== 'coliform') { const k = `${r.contaminantId}|${r.site.toLowerCase()}|${r.date}`; seen.set(k, [...(seen.get(k) ?? []), r]); }
  for (const [k, rs] of seen) if (rs.length > 1) add({ id: `conflict:${k}`, severity: 'review', step: 'results', rowId: rs[1].id, title: `${rs[0].rawName} at ${rs[0].site} has ${rs.length} different results for one day`, detail: `${rs.map(r => `${r.rawValue} ${r.rawUnit}`).join(' and ')}. Both are used. Leave one out if it was a lab repeat.` });
  for (const x of combineParts(live).partial) add({ id: `partial:${x.parent}:${x.site}:${x.date}`, severity: 'review', step: 'results', title: `${nm(x.parent)} at ${x.site} cannot be added up`, detail: x.missing.length ? `Missing: ${listText(x.missing)}. Ask the lab for the total.` : 'One of the parts could not be read.' });
  const dropped = p.results.filter(r => r.excluded === 'duplicate').length;
  if (dropped) add({ id: 'dupes', severity: 'info', step: 'results', title: `${dropped} repeated row${dropped > 1 ? 's were' : ' was'} left out`, detail: 'Same item, place, date and value as another row, even if the unit was written differently.' });
  // months with no result in something sampled monthly
  for (const id of ['coliform', 'ecoli', 'chlorine', 'chloramines', 'turbidity']) {
    const months = new Set(live.filter(r => r.contaminantId === id && r.date && yearOf(r.date) === p.year).map(r => +r.date!.slice(5, 7)));
    if (months.size >= 7 && months.size < 12) {
      const gaps = Array.from({ length: 12 }, (_, i) => i + 1).filter(m => !months.has(m));
      const covered = p.violations.some(v => v.kind === 'monitoring' && (v.contaminantId === id || (['coliform', 'ecoli'].includes(id) && ['coliform', 'ecoli'].includes(v.contaminantId ?? ''))));
      const label = id === 'coliform' ? 'Total coliform' : nm(id);
      add({ id: `gap:${id}`, severity: covered ? 'info' : 'review', step: 'events', title: `${label} has no result for ${listText(gaps.map(monthName))}`, detail: covered ? 'You have recorded a missed test for this, so it is explained in the report.' : 'It was sampled in most other months. If a test was missed, record it under Year’s events.', cite: CITES.violations });
    }
  }

  // --- calculated results
  for (const f of findings) {
    const c = byId(f.contaminantId)!; const u = unitShort[c.ccrUnit];
    const vio = p.violations.find(v => v.contaminantId === c.id && (v.kind === 'mcl' || v.kind === 'treatment'));
    if (f.status === 'above') {
      if (c.limitKind === 'AL') {
        add({ id: `al:${c.id}`, severity: vio || p.notViolation[c.id]?.trim() ? 'info' : 'block', step: 'events', contaminantId: c.id, title: `${c.name} is above the action level: ${f.levelText} ${u} against ${f.limit}`, detail: 'The report must say so and describe what you are doing about it. This is not a limit violation by itself, but it may trigger public notice.', cite: CITES.leadTable });
      } else add({ id: `over:${c.id}`, severity: vio || p.notViolation[c.id]?.trim() ? 'info' : 'block', step: 'events', contaminantId: c.id, title: `${c.name} is above the limit: ${f.levelText} ${u} against ${f.limitText}`, detail: vio ? 'A violation entry explains it, and the health effects language is in the report.' : 'Record the violation, or explain why the state did not count it as one. The report needs the length, the health effects and what you did.', cite: CITES.health });
      if (f.lraaAbove && f.lraaAbove.length > 1) add({ id: `lraa-multi:${c.id}`, severity: 'info', step: 'results', title: `${f.lraaAbove.length} places are above the ${c.name.toLowerCase()} limit`, detail: `All are listed in the report: ${f.lraaAbove.map(x => `${x.site} ${fmtAvg(x.value)}`).join(', ')}.`, cite: CITES.table });
    }
    if (f.status === 'rounding') add({ id: `round:${c.id}`, severity: 'review', step: 'results', title: `${c.name} is at the limit once rounded`, detail: `${f.levelText} ${u} rounds to ${f.limit}. The report shows it as meeting the limit. Confirm with your state.` });
    if (c.id === 'ecoli' && (f.level ?? 0) > 0) add({ id: 'ecoli', severity: vio || p.notViolation.ecoli?.trim() ? 'info' : 'block', step: 'events', contaminantId: 'ecoli', title: `E. coli was found in ${f.level} sample${f.level! > 1 ? 's' : ''}`, detail: 'Whether this broke the limit depends on the repeat samples. Record the violation, or explain why it was not one.', cite: CITES.health });
    if (c.id === 'turbidity' && f.status === 'judge' && p.turbidityLowestPct === null) add({ id: 'turbidity', severity: 'block', step: 'events', title: 'Add the lowest monthly percentage for turbidity', detail: 'Filtered systems report the highest single reading and the lowest monthly percentage of samples that met the limit.', cite: CITES.table });
    if (c.basis === 'p90' && f.smallN) add({ id: `p90n:${c.id}`, severity: 'review', step: 'results', title: `Only ${f.nSamples} ${c.name.toLowerCase()} sample${f.nSamples > 1 ? 's' : ''}`, detail: 'With fewer than five, the highest result stands as the 90th percentile. That is only allowed if the state let you take fewer.', cite: CITES.leadTable });
    if (f.interpolated) add({ id: `p90i:${c.id}`, severity: 'review', step: 'results', title: `${c.name}: the 90th percentile falls between two samples`, detail: `We used ${f.levelText} ${u}, part-way between ${fmtAvg(f.interpolated.lower)} and ${fmtAvg(f.interpolated.upper)}. Some states round to a sample instead. ${compare(f.interpolated.upper, f.limit!, c.limitDecimals) === 'above' && f.status !== 'above' ? 'Rounding up would put you above the action level. ' : ''}Use the figure in your state letter.`, cite: CITES.leadTable });
    if (c.id === 'lead' && f.level! > 10 && f.limit === 15) add({ id: 'lead2027', severity: f.status === 'above' ? 'info' : 'review', step: 'results', title: `Lead at ${f.levelText} ppb ${f.status === 'above' ? 'is also' : 'meets today’s action level but is'} above the one coming`, detail: 'The action level drops from 15 to 10 ppb on November 1, 2027. Talk to your state before the next round of sampling.', cite: { ref: '40 CFR 141.80', url: URLS.s80, status: 'read' } });
    if (f.windowsIncomplete) add({ id: `win:${c.id}`, severity: 'review', step: 'results', title: `${c.name}: some yearly averages have fewer than four quarters`, detail: `Averages early in ${f.fromYear} need results from late ${f.fromYear - 1}. ${f.basisUsed === 'Yearly average' ? 'Add the missing quarters if you have them.' : 'Paste those too, or a higher average could be missed.'}`, cite: CITES.table });
    if (f.olderThanYear) add({ id: `older:${c.id}`, severity: 'info', step: 'results', title: `${c.name} was last tested in ${f.fromYear}`, detail: 'The date is printed in the table, with a note that not everything is tested every year.', cite: CITES.older });
    if (c.id === 'fluoride' && f.level! > 2 && f.level! <= 4) add({ id: 'fluoride', severity: 'review', step: 'events', title: `Fluoride at ${f.levelText} ppm is above 2 ppm`, detail: 'That is below the limit of 4 but above the level where children’s teeth can be marked. A separate notice to customers is required within 12 months, with set wording. See 141.208.', cite: CITES.fluoride });
    if (c.statusNote && f.status !== 'nd') add({ id: `status:${c.id}`, severity: 'review', step: 'results', title: `${c.name}: this rule is changing`, detail: c.statusNote.value, cite: { ref: 'PFAS drinking water rule', url: c.statusNote.prov.url!, status: 'read' } });
  }
  for (const k of ['arsenic', 'nitrate']) { const b = wording.find(x => x.key === k); if (b) add({ id: `trigger:${k}`, severity: 'info', step: 'wording', title: `A statement about ${k} was added`, detail: b.why, cite: b.cite }); }

  // --- year's events
  for (const v of p.violations) {
    const gaps = [!v.title.trim() && 'a title', !v.start && 'a start date', !v.whatHappened.trim() && 'what happened', !v.whatWeDid.trim() && 'what you did about it'].filter(Boolean) as string[];
    if (gaps.length) add({ id: `vio:${v.id}`, severity: 'block', step: 'events', title: `Finish the entry “${v.title || 'Untitled'}”`, detail: `Still needs ${listText(gaps)}.`, cite: CITES.violations });
    if (v.start && v.end && v.end < v.start) add({ id: `viod:${v.id}`, severity: 'block', step: 'events', title: `Check the dates on “${v.title}”`, detail: 'It ends before it starts.' });
  }
  for (const q of openQuestions(p)) {
    const a = p.questions[q.id];
    const needsEntry = q.id === 'missed' || q.id === 'otherViolation';
    if (!a?.answer) add({ id: `q:${q.id}`, severity: 'block', step: 'events', title: q.ask, detail: 'Not answered yet.', cite: q.cite });
    else if (a.answer === 'yes' && needsEntry && !p.violations.some(v => (q.id === 'missed' ? v.kind === 'monitoring' || v.kind === 'reporting' : v.kind !== 'monitoring'))) add({ id: `q:${q.id}`, severity: 'block', step: 'events', title: 'You said yes, but there is no entry for it', detail: q.ask, cite: q.cite });
    else if (a.answer === 'yes' && !needsEntry && !a.text.trim()) add({ id: `q:${q.id}`, severity: 'block', step: 'events', title: `Write a sentence for “${q.section}”`, detail: q.ask, cite: q.cite });
    else if (a.answer === 'no' && q.id === 'missed' && p.violations.some(v => v.kind === 'monitoring')) add({ id: `q:${q.id}:x`, severity: 'review', step: 'events', title: 'You said no test was missed, but there is a missed-test entry', detail: 'Change one or the other.', cite: q.cite });
  }

  // --- official wording and limits
  for (const b of wording) if (!isResolved(p, b)) { const gap = blanks(wordingText(p, b)); const signed = !!p.official[b.key]?.checkedBy.trim();
    add({ id: `word:${b.key}`, severity: 'block', step: 'wording', todo: 'wording', title: `Check the wording: ${b.title}`, detail: signed && isStale(p, b) ? 'The standard text changed after this was checked.' : isAltered(p, b) ? 'This wording is fixed by the rule and has been changed.' : gap.length ? `Fill in the blank: ${gap.join(', ')}` : 'The wording comes from the rule. Someone at the system has to read it and put a name to it.', cite: b.cite }); }
  const valuesToCheck = unverifiedLimits(findings);
  for (const id of valuesToCheck) if (!p.valueChecks[id]?.by.trim()) { const c = byId(id)!; add({ id: `val:${id}`, severity: 'block', step: 'wording', todo: 'value', contaminantId: id, title: `Check ${c.name} against Appendix A`, detail: [c.limit.prov.status === 'unverified' && `limit ${c.limit.value ?? c.limitText}`, c.goal.prov.status === 'unverified' && `goal ${c.goal.value ?? 'none'}`, c.typicalSource.prov.status === 'unverified' && 'typical source'].filter(Boolean).join(', ') + ' not yet confirmed.', cite: CITES.table }); }
  if (!p.attestation.tableCompared || !p.attestation.stateRules || !p.attestation.by.trim()) add({ id: 'attest', severity: 'block', step: 'checks', title: 'Sign off the final read-through', detail: 'Someone at the system has to compare the table with the rule and check for state requirements.' });

  const openBlocks = checks.filter(c => c.severity === 'block');
  const openReviews = checks.filter(c => c.severity === 'review' && p.acknowledged[c.id] !== ackText(c));
  return { findings, wording, checks, openBlocks, openReviews, canFinalise: !openBlocks.length && !openReviews.length, valuesToCheck };
}
/** Same content gives the same stamp, whatever order the keys are in. */
export function stamp(p: Project): string {
  const sorted = (v: unknown): unknown => Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k, x]) => x !== undefined && k !== 'final' && k !== 'finalStamp').sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, sorted(x)])) : v;
  const s = JSON.stringify(sorted(p)); let a = 0x811c9dc5, b = 0x1000193;
  for (let i = 0; i < s.length; i++) { a = Math.imul(a ^ s.charCodeAt(i), 0x01000193); b = Math.imul(b + s.charCodeAt(i), 0x5bd1e995) ^ (b >>> 13); }
  return (a >>> 0).toString(16) + (b >>> 0).toString(16);
}
export function markFinal(p: Project) { p.final = true; p.finalStamp = stamp(p); }
/** Final only while every check still passes and nothing has changed since sign-off. */
export const isFinal = (p: Project, e = evaluate(p)) => p.final && p.finalStamp === stamp(p) && e.canFinalise;
export { LIBRARY };
