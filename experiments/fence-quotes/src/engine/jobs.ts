import type { Company, FenceOption, Gate, Job, Obstacle, PriceBook, Rates, Run, Site } from './types';
import { defaultBook, defaultRates } from './book';
import { defaultOptions, optionFor, SYSTEMS } from './systems';
import { newSegment, nextPoint } from './geometry';
import { uid } from './units';

export interface Defaults { book: PriceBook; rates: Rates; company: Company; nextNumber: number }
export const emptySite = (): Site => ({ runs: [], gates: [], obstacles: [], background: null, lengthBasis: 'ground', frostDepthIn: 0 });
export const sampleCompany: Company = { name: 'Sample Fence Co.', phone: '(555) 010-0142', email: 'office@example.com', address: '12 Yard Road, Sampletown', license: '' };
export const freshDefaults = (): Defaults => ({ book: defaultBook(), rates: defaultRates(), company: { ...sampleCompany }, nextNumber: 1001 });
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

export function newJob(d: Defaults, p: Partial<Job> = {}): Job {
  const options = p.options ?? defaultOptions(), now = new Date().toISOString();
  return {
    schema: 1, id: uid('job'), name: 'New job', sample: false, createdAt: now, updatedAt: now,
    customer: { name: '', phone: '', email: '', address: '', notes: '' }, site: emptySite(), crewOptionId: options[0]!.id, extras: [],
    book: clone(d.book), rates: clone(d.rates), company: clone(d.company), locateTicket: '',
    proposal: {
      number: `P-${d.nextNumber}`, date: today(), validDays: 30, scope: '', permitBy: 'customer', startWindow: 'Agreed with you after signing and utility marking',
      inclusions: ['All materials and labor for the option you choose', 'Posts set in concrete', 'Site left clean when the work is done'],
      exclusions: ['Permit and HOA fees', 'Hand digging through rock or buried concrete', 'Repair of private lines that were not pointed out', 'Clearing trees or brush from the fence line'],
      deposit: [{ id: uid('d'), label: 'On signing', pct: 10 }, { id: uid('d'), label: 'When posts are set', pct: 40 }, { id: uid('d'), label: 'When the job is done', pct: 50 }],
    },
    ...p, options,
  };
}
/** Build a run from typed sides: [length, turn before this side] */
export function runFrom(sides: { len: number; turn?: number; slopePct?: number; grade?: 'rack' | 'step'; tearOut?: Run['segments'][number]['tearOut'] }[], start = { x: 0, y: 0 }): Run {
  let run: Run = { id: uid('r'), points: [start], segments: [], closed: false };
  for (const s of sides) run = { ...run, points: [...run.points, nextPoint(run, s.len, s.turn ?? 0)], segments: [...run.segments, newSegment({ slopePct: s.slopePct ?? 0, grade: s.grade ?? 'rack', tearOut: s.tearOut ?? 'none' })] };
  return run;
}
export function sampleJobs(d: Defaults): Job[] {
  const mk = (n: number, name: string, p: Partial<Job>, more: (j: Job) => void = () => {}) => { const j = newJob({ ...d, company: sampleCompany, book: defaultBook(), rates: defaultRates() }, { id: `sample-${n}`, name, sample: true, ...p }); j.proposal.number = `SAMPLE-${n}`; more(j); return j; };
  const straight = runFrom([{ len: 96 }]);
  const L = runFrom([{ len: 64 }, { len: 38.5, turn: 90 }], { x: 0, y: 0 });
  const slope = runFrom([{ len: 42 }, { len: 110, turn: 90, slopePct: 12, grade: 'step', tearOut: 'wood' }, { len: 36, turn: 90 }]);
  return [
    mk(1, 'Straight back line', { customer: { name: 'Dana Sample', phone: '(555) 010-0110', email: 'dana@example.com', address: '418 Harlan St, Sampletown', notes: 'Neighbor is fine with the line. Dog in the yard.' }, site: { ...emptySite(), runs: [straight] } }),
    mk(2, 'L-shaped yard with a gate', {
      customer: { name: 'Lee Sample', phone: '(555) 010-0127', email: 'lee@example.com', address: '77 Cutler Ave, Sampletown', notes: 'Wants the dog kept in. Gate wide enough for the mower.' },
      site: { ...emptySite(), runs: [L], gates: [{ id: 'g-walk', segmentId: L.segments[1]!.id, offset: 6, opening: 4, kind: 'walk' }], obstacles: [{ id: 'ob-ac', x: 58, y: 9, kind: 'structure', note: 'AC unit', extraHours: 0 }] },
      options: [optionFor('Good', 'cl-galv'), optionFor('Better', 'cl-black'), optionFor('Best', 'vinyl-privacy')],
    }),
    mk(3, 'Sloped yard, double gate, tear-out', {
      customer: { name: 'Ray Sample', phone: '(555) 010-0163', email: 'ray@example.com', address: '2205 Ridge Rd, Sampletown', notes: 'Old fence is leaning. Trailer goes through the double gate.' },
      site: {
        ...emptySite(), frostDepthIn: 30, runs: [slope],
        gates: [{ id: 'g-dbl', segmentId: slope.segments[0]!.id, offset: 14, opening: 10, kind: 'double' }, { id: 'g-side', segmentId: slope.segments[2]!.id, offset: 20, opening: 4, kind: 'walk' }],
        obstacles: [{ id: 'ob-tree', x: 45, y: 58, kind: 'tree', note: 'Oak, roots on the line', extraHours: 1.5 }, { id: 'ob-gas', x: 36, y: 8, kind: 'utility', note: 'Gas meter', extraHours: 0 }],
      },
    }, j => { j.rates.customerTaxPct = 6; j.extras = [{ id: 'x-1', label: 'Skid steer day rental', qty: 1, unitCents: 28500 }]; j.proposal.exclusions = j.proposal.exclusions.filter(e => !e.startsWith('Clearing')); }),
  ];
}

// ---------- import / export ----------
export const exportJob = (j: Job) => JSON.stringify({ app: 'postline', kind: 'job', job: j }, null, 2);
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const n = (v: unknown, def: number, lo = -1e7, hi = 1e9) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def);
const s = (v: unknown, def = '', max = 4000) => (typeof v === 'string' ? v.slice(0, max) : def);
const arr = (v: unknown) => (Array.isArray(v) ? v : []);
const oneOf = <T extends string>(v: unknown, xs: readonly T[], d: T): T => (xs.includes(v as T) ? (v as T) : d);

/** Reads a job file. Unknown or broken fields fall back to defaults; a file that is not a job is refused. */
export function importJob(text: string, d: Defaults): { ok: true; job: Job } | { ok: false; error: string } {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return { ok: false, error: 'That file is not readable JSON. Pick a job file exported from Postline.' }; }
  const j = isObj(raw) && isObj(raw.job) ? raw.job : raw;
  if (!isObj(j) || !isObj(j.site) || !Array.isArray(j.options)) return { ok: false, error: 'That file is JSON, but it is not a Postline job.' };
  if (j.schema !== 1) return { ok: false, error: 'That job was saved by a different version of Postline and cannot be opened here.' };
  const base = newJob(d), st = j.site;
  const runs: Run[] = arr(st.runs).filter(isObj).map(r => {
    const points = arr(r.points).filter(isObj).map(p => ({ x: n(p.x, 0, -1e5, 1e5), y: n(p.y, 0, -1e5, 1e5) })), closed = r.closed === true && points.length >= 3;
    const want = closed ? points.length : Math.max(0, points.length - 1), segs = arr(r.segments);
    return { id: s(r.id) || uid('r'), points, closed, segments: Array.from({ length: want }, (_, i) => { const g = isObj(segs[i]) ? segs[i] : {}; return { id: s(g.id) || uid('s'), slopePct: n(g.slopePct, 0, -100, 100), grade: oneOf(g.grade, ['rack', 'step'] as const, 'rack'), tearOut: oneOf(g.tearOut, ['none', 'wood', 'chainlink', 'vinyl', 'other'] as const, 'none') }; }) };
  });
  const gates: Gate[] = arr(st.gates).filter(isObj).map(g => ({ id: s(g.id) || uid('g'), segmentId: s(g.segmentId), offset: n(g.offset, 0, 0, 1e5), opening: n(g.opening, 4, 0, 100), kind: oneOf(g.kind, ['walk', 'double'] as const, 'walk') }));
  const obstacles: Obstacle[] = arr(st.obstacles).filter(isObj).map(o => ({ id: s(o.id) || uid('b'), x: n(o.x, 0), y: n(o.y, 0), kind: oneOf(o.kind, ['tree', 'rock', 'utility', 'structure', 'other'] as const, 'other'), note: s(o.note, '', 200), extraHours: n(o.extraHours, 0, 0, 1000) }));
  const b = st.background;
  const background = isObj(b) && typeof b.dataUrl === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(b.dataUrl) ? { dataUrl: b.dataUrl, w: n(b.w, 800, 1), h: n(b.h, 600, 1), ftPerPx: n(b.ftPerPx, 0.1, 1e-5, 1e3), x: n(b.x, 0), y: n(b.y, 0), opacity: n(b.opacity, 0.6, 0, 1), calibrated: b.calibrated === true } : null;
  const options: FenceOption[] = arr(j.options).filter(isObj).slice(0, 6).map(o => {
    const sp = isObj(o.spec) ? o.spec : {}, sys = SYSTEMS.find(x => x.id === sp.systemId) ?? SYSTEMS[0]!, def = optionFor(s(o.tier, 'Option', 40), sys.id), spec = { ...def.spec } as unknown as Record<string, unknown>;
    for (const k of Object.keys(spec)) { const a = spec[k], v = sp[k]; if (k === 'systemId' || k === 'kind') continue; if (typeof a === 'number') { if (typeof v === 'number' && Number.isFinite(v) && v >= 0) spec[k] = v; } else if (typeof a === typeof v) spec[k] = v; }
    const fs = spec as unknown as FenceOption['spec'];
    if (!sys.heights.includes(fs.heightFt)) fs.heightFt = def.spec.heightFt;
    if (!(fs.maxSpacingFt >= 1)) fs.maxSpacingFt = def.spec.maxSpacingFt;
    if (![50, 60, 80].includes(fs.bagLb)) fs.bagLb = 60;
    if (![8, 16].includes(fs.railStockFt)) fs.railStockFt = 8;
    fs.rails = Math.min(8, Math.max(1, Math.round(fs.rails)));
    fs.layoutMode = oneOf(fs.layoutMode, ['even', 'full'] as const, def.spec.layoutMode); fs.species = oneOf(fs.species, ['pine', 'cedar'] as const, def.spec.species); fs.woodStyle = oneOf(fs.woodStyle, ['privacy', 'board-on-board', 'spaced'] as const, def.spec.woodStyle); fs.coating = oneOf(fs.coating, ['galv', 'black'] as const, def.spec.coating);
    const ov = isObj(o.qtyOverrides) ? Object.fromEntries(Object.entries(o.qtyOverrides).filter((e): e is [string, number] => typeof e[1] === 'number' && e[1] >= 0)) : {};
    return { id: s(o.id) || def.id, tier: def.tier, title: s(o.title, def.title, 120), blurb: s(o.blurb, def.blurb, 400), enabled: o.enabled !== false, spec: fs, qtyOverrides: ov };
  });
  if (!options.length) return { ok: false, error: 'That job has no fence options in it.' };
  const book: PriceBook = { ...base.book };
  if (isObj(j.book)) for (const [id, it] of Object.entries(j.book)) if (book[id] && isObj(it)) book[id] = { ...book[id]!, cents: Math.round(n(it.cents, book[id]!.cents, 0)), label: s(it.label, book[id]!.label, 160), sample: it.sample !== false };
  const rates = clone(base.rates), rr = isObj(j.rates) ? j.rates : {};
  for (const k of Object.keys(rates) as (keyof Rates)[]) { if (k === 'labor') { const l = isObj(rr.labor) ? rr.labor : {}; for (const q of Object.keys(rates.labor) as (keyof Rates['labor'])[]) rates.labor[q] = n(l[q], rates.labor[q], 0, 1000); } else if (k === 'profitMode') rates.profitMode = oneOf(rr.profitMode, ['margin', 'markup'] as const, rates.profitMode); else rates[k] = n(rr[k], rates[k], 0); }
  if (rates.tearFtPerLoad < 1) rates.tearFtPerLoad = 80;
  const text2 = <T extends object>(def: T, v: unknown): T => { const o = isObj(v) ? v : {}; return Object.fromEntries(Object.entries(def).map(([k, x]) => [k, typeof x === 'string' ? s(o[k], x) : x])) as T; };
  const pr = isObj(j.proposal) ? j.proposal : {}, dep = arr(pr.deposit).filter(isObj).slice(0, 8).map(x => ({ id: s(x.id) || uid('d'), label: s(x.label, 'Payment', 120), pct: n(x.pct, 0, 0, 100) }));
  const list = (v: unknown, def: string[]) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').map(x => x.slice(0, 300)).slice(0, 30) : def);
  const job: Job = {
    ...base, name: s(j.name, 'Imported job', 120), sample: j.sample === true, createdAt: s(j.createdAt, base.createdAt), customer: text2(base.customer, j.customer), company: text2(base.company, j.company), locateTicket: s(j.locateTicket, '', 80),
    site: { runs, gates, obstacles, background, lengthBasis: oneOf(st.lengthBasis, ['ground', 'level'] as const, 'ground'), frostDepthIn: n(st.frostDepthIn, 0, 0, 96) },
    options, crewOptionId: options.some(o => o.id === j.crewOptionId) ? s(j.crewOptionId) : options[0]!.id,
    extras: arr(j.extras).filter(isObj).slice(0, 40).map(x => ({ id: s(x.id) || uid('e'), label: s(x.label, 'Extra', 160), qty: n(x.qty, 1, 0, 1e5), unitCents: Math.round(n(x.unitCents, 0, 0)) })), book, rates,
    proposal: { ...base.proposal, number: s(pr.number, base.proposal.number, 40), date: /^\d{4}-\d\d-\d\d$/.test(s(pr.date)) ? s(pr.date) : base.proposal.date, validDays: Math.round(n(pr.validDays, 30, 1, 365)), scope: s(pr.scope), startWindow: s(pr.startWindow, base.proposal.startWindow, 200), permitBy: oneOf(pr.permitBy, ['customer', 'contractor', 'not-needed'] as const, 'customer'), inclusions: list(pr.inclusions, base.proposal.inclusions), exclusions: list(pr.exclusions, base.proposal.exclusions), deposit: dep.length ? dep : base.proposal.deposit },
  };
  return { ok: true, job };
}
