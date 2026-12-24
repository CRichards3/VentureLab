import type { Project, Result, SystemProfile } from './types';
import { importText, revalue } from './parse';
import messy from '../../fixtures/larkmoor-messy.tsv?raw';
import cleanCsv from '../../fixtures/clean-groundwater.csv?raw';

export const MESSY = messy, CLEAN = cleanCsv;

export const emptySystem = (): SystemProfile => ({
  name: '', pwsid: '', kind: 'Community water system', population: null, contactName: '', contactTitle: '', phone: '', email: '', address: '', website: '',
  sources: [{ name: '', kind: 'groundwater', where: '' }], treatment: '', filtersSurfaceWater: false, assessment: '', meetings: '', paperCopy: '', translation: '', leadEfforts: '', serviceLines: '', delivery: '',
});
export const emptyProject = (year = 2026): Project => ({
  format: 'plainwater-project', version: 1, sample: false, year, system: emptySystem(), results: [], violations: [], notViolation: {}, questions: {}, official: {}, valueChecks: {}, acknowledged: {}, turbidityLowestPct: null,
  attestation: { by: '', on: '', tableCompared: false, stateRules: false }, final: false,
});

/** Import plus the bookkeeping for repeats, so nothing disappears without a trace. */
export function importInto(p: Project, text: string, map?: Parameters<typeof importText>[1]) {
  const o = importText(text, map, p.results.filter(r => !r.excluded));
  if (text.includes('SAMPLE DATA - invented')) for (const r of o.results) r.demo = true;
  const dropped: Result[] = o.duplicates.map(d => ({ ...d.dropped, excluded: 'duplicate' }));
  return { outcome: o, project: { ...p, results: [...p.results, ...o.results, ...dropped], final: false } };
}

const none = (ids: string[]) => Object.fromEntries(ids.map(i => [i, { answer: 'no' as const, text: '' }]));

export function sampleClean(): Project {
  const p = emptyProject(2026); p.sample = true;
  p.system = { ...emptySystem(), name: 'Quarry Bend Mobile Home Community (sample)', pwsid: 'ZZ0000001', population: 140, contactName: 'Dana Sample', contactTitle: 'park manager', phone: '555-0101', email: 'water@quarrybend.example', address: '1 Example Lane, Sampleton', website: 'quarrybend.example/water',
    sources: [{ name: 'Well 1', kind: 'groundwater', where: '310 feet deep, behind the clubhouse' }], treatment: 'We add chlorine at the well to kill germs.',
    assessment: 'Finished in 2019. Ask the park office for a copy.', meetings: 'Residents can raise water questions at the park meeting, first Tuesday of the month, 6:30 pm, clubhouse.', paperCopy: 'Ask at the park office or call 555-0101.', translation: 'Llame al 555-0101 para obtener ayuda en español.',
    leadEfforts: 'We check water quality at the well every month to limit pipe corrosion.', serviceLines: 'All 62 service lines are plastic or copper. The list is at the park office.', delivery: 'waiver' };
  p.questions = none(['missed', 'otherViolation', 'assessment', 'deficiency', 'variance', 'crypto', 'unregulated']);
  return importInto(p, CLEAN).project;
}

export function sampleMessy(fixed = true): Project {
  const p = emptyProject(2026); p.sample = true;
  p.system = { ...emptySystem(), name: 'Larkmoor Water Association (sample)', pwsid: 'ZZ0000002', population: 1180, contactName: 'Lee Example', contactTitle: 'operator', phone: '555-0142', email: 'operator@larkmoor.example', address: '20 Example Road, Larkmoor', website: 'larkmoor.example/water',
    sources: [{ name: 'Well 3', kind: 'groundwater', where: 'Example Road pump house' }, { name: 'Well 4', kind: 'groundwater', where: 'north of the storage tank' }], treatment: 'We add chlorine to kill germs and store the water in a 100,000-gallon tank.',
    assessment: 'Finished in 2021. Call 555-0142 for a copy.', meetings: 'The board meets on the second Thursday of each month at 7 pm in the Larkmoor grange hall. Members and tenants are welcome.', paperCopy: 'Call 555-0142 and we will mail one.', translation: 'Llame al 555-0142 para obtener ayuda en español.',
    leadEfforts: 'We sample household taps and replace lead or galvanized service lines when we find them.', serviceLines: 'The inventory is posted at larkmoor.example/lines and kept at the office.', delivery: 'electronic' };
  p.questions = { ...none(['otherViolation', 'assessment', 'deficiency', 'variance', 'crypto', 'unregulated']), missed: { answer: 'yes', text: '' } };
  p.violations = [
    { id: 'v1', kind: 'mcl', contaminantId: 'tthm', title: 'Too much TTHM at one end of the system', start: '2026-07-01', end: '2026-12-31', whatHappened: 'The yearly average at sampling site DBP-2 was above the limit of 80 ppb in the last half of the year.', whatWeDid: 'We flushed the dead-end line every two weeks, lowered the tank level so water does not sit as long, and are testing again each quarter.' },
    { id: 'v2', kind: 'monitoring', contaminantId: 'coliform', title: 'We missed the September test for coliform bacteria', start: '2026-09-01', end: '2026-09-30', whatHappened: 'We did not take the required monthly sample in September, so we cannot say whether bacteria were present that month.', whatWeDid: 'We sampled on October 13 and found no bacteria. A second person now has the sampling calendar.' },
  ];
  const q = importInto(p, MESSY).project;
  if (fixed) q.results = q.results.map(r => (r.contaminantId === 'copper' && r.rawValue === '310' ? revalue({ ...r, unit: 'µg/L', rawUnit: 'ug/L (corrected)' }) : r));
  return q;
}

/** Next year's report: keep the system, the older results and the pasted wording; ask everything else again. */
export function nextYear(p: Project): Project {
  const e = emptyProject(p.year + 1);
  return { ...e, sample: p.sample, system: structuredClone(p.system), results: structuredClone(p.results), official: Object.fromEntries(Object.entries(p.official).map(([k, o]) => [k, { ...o, checkedBy: '' }])) };
}

export function saveProject(p: Project): string { return JSON.stringify(p, null, 1); }
export function loadProject(text: string): Project {
  let o: unknown;
  try { o = JSON.parse(text); } catch { throw new Error('This file is not a Plainwater project. It could not be read as JSON.'); }
  const p = o as Project;
  if (!p || p.format !== 'plainwater-project') throw new Error('This file is not a Plainwater project.');
  if (p.version !== 1) throw new Error(`This project was saved by a different version (${String(p.version)}).`);
  if (!Array.isArray(p.results) || !Array.isArray(p.violations) || typeof p.year !== 'number') throw new Error('This project file is damaged: results or year are missing.');
  const e = emptyProject(p.year);
  return { ...e, ...p, system: { ...e.system, ...p.system, sources: Array.isArray(p.system?.sources) ? p.system.sources : e.system.sources }, attestation: { ...e.attestation, ...p.attestation }, results: p.results.map(r => revalue(r)) };
}
