import type { Result, Unit } from './types';
import { byId, matchName, targetUnit, UNREGULATED } from './library';
import { convert, familyOf, NO3_TO_N, parseUnit, sigfigsOf, clean } from './units';

export type Field = 'name' | 'result' | 'unit' | 'date' | 'site' | 'limitOfDetection' | 'qualifier' | 'ignore';
export interface Table { header: string[]; rows: { line: number; cells: string[] }[]; skipped: { line: number; text: string }[]; hasHeader: boolean; delimiter: string }

const HEAD: [Field, RegExp][] = [
  ['limitOfDetection', /^(mrl|mdl|rl|dl|pql|dlr|reporting limit|detection limit|min\.? ?reporting)/i],
  ['name', /analyte|contaminant|parameter|compound|chemical|^test( name)?$|constituent/i],
  ['unit', /^units?( of measure)?$|^u\/?o?m$|^u\/m$/i],
  ['date', /date|sampled|collected/i],
  ['site', /site|location|^loc\.?$|sample ?(point|pt)|station|address|^tap$|source|sample ?id/i],
  ['qualifier', /qual|flag/i],
  ['result', /result|value|concentration|finding|amount|level/i],
];
export function guessField(h: string): Field {
  const t = h.trim();
  for (const [f, re] of HEAD) if (re.test(t)) return f;
  return 'ignore';
}

function splitLine(line: string, d: string): string[] {
  if (d === ' ') return line.trim().split(/\s{2,}/).map(s => s.trim());
  const out: string[] = []; let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"' && cur.trim() === '') { q = true; cur = ''; }
    else if (c === d) { out.push(cur.trim()); cur = ''; }
    else cur += c;
  }
  out.push(cur.trim());
  return out;
}

export function parseTable(text: string): Table {
  const lines = text.replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '').split('\n');
  const score = (d: string) => lines.filter(l => l.trim()).map(l => splitLine(l, d).length).filter(n => n >= 3).length;
  const delimiter = ['\t', ',', ';', '|', ' '].map(d => [d, score(d)] as const).sort((a, b) => b[1] - a[1])[0][0];
  const split = lines.map((l, i) => ({ line: i + 1, text: l, cells: splitLine(l, delimiter) }));
  // header = first line where two or more cells name a known column and nothing on it is a known contaminant
  let hi = split.findIndex(r => new Set(r.cells.map(guessField).filter(f => f !== 'ignore')).size >= 2 && !r.cells.some(c => matchName(c)) && r.cells.some(c => ['name', 'result'].includes(guessField(c))));
  if (hi < 0) { // headings we do not know: a first full row of plain words with no contaminant in it
    const f = split.findIndex(r => r.cells.filter(Boolean).length >= 3);
    if (f >= 0 && f < split.length - 1 && split[f].cells.every(c => !/\d/.test(c) && !matchName(c) && !parseValue(c).ok)) hi = f;
  }
  const width = hi >= 0 ? split[hi].cells.length : Math.max(...split.map(r => r.cells.length), 0);
  const body = split.slice(hi + 1);
  const rows = body.filter(r => r.cells.filter(Boolean).length >= 3 || r.cells.some(c => matchName(c)));
  const skipped = [...split.slice(0, Math.max(hi, 0)), ...body.filter(r => !rows.includes(r))].filter(r => r.text.trim()).map(r => ({ line: r.line, text: r.text }));
  return {
    header: hi >= 0 ? split[hi].cells : Array.from({ length: width }, (_, i) => `Column ${i + 1}`),
    rows: rows.map(r => ({ line: r.line, cells: r.cells })), skipped, hasHeader: hi >= 0, delimiter,
  };
}

/** Guess what each column holds: from its heading, or from its contents when there is no heading. */
export function guessMapping(t: Table): Field[] {
  const used = new Set<Field>();
  const take = (f: Field): Field => { if (f === 'ignore') return f; if (used.has(f)) return 'ignore'; used.add(f); return f; };
  const bySite = t.header.some(h => guessField(h) === 'site' && !/sample ?id/i.test(h));
  const out: Field[] = t.hasHeader ? t.header.map(h => (bySite && /sample ?id/i.test(h) ? 'ignore' : take(guessField(h)))) : t.header.map(() => 'ignore');
  // whatever the headings did not settle, work out from what is in the column
  const n = Math.max(1, t.rows.length);
  return out.map((f, i) => {
    if (f !== 'ignore' || (t.hasHeader && ['name', 'result', 'unit', 'date'].every(x => used.has(x as Field)))) return f;
    const col = t.rows.map(r => r.cells[i] ?? '');
    const frac = (fn: (s: string) => boolean) => col.filter(fn).length / n;
    if (frac(s => !!matchName(s)) > 0.5) return take('name');
    if (frac(s => { const u = parseUnit(s).unit; return !!u && u !== 'other'; }) > 0.5) return take('unit');
    if (frac(s => !!parseDate(s) && /\D/.test(s)) > 0.5) return take('date');
    if (frac(s => parseValue(s).ok) > 0.6) return take('result');
    if (frac(s => !!s) > 0.5) return take('site');
    return 'ignore';
  });
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
function iso(y: number, m: number, d: number): string | null {
  if (y < 100) y += 2000;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (y < 1990 || y > 2100 || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return dt.toISOString().slice(0, 10);
}
/** US order (month first) for slashed dates. Accepts ISO, 14-Mar-26, Mar 14, 2026 and spreadsheet serial numbers. */
export function parseDate(raw: string): string | null {
  const s = raw.trim().replace(/[ T]\d{1,2}:\d{2}(:\d{2})?\s*([ap]m)?$/i, '');
  let m;
  if ((m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/))) return iso(+m[1], +m[2], +m[3]);
  if ((m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/))) return iso(+m[3], +m[1], +m[2]);
  if ((m = s.match(/^(\d{1,2})[- ]([a-z]{3})[a-z]*[-, ]+(\d{2}|\d{4})$/i))) { const k = MONTHS.indexOf(m[2].toLowerCase()); return k < 0 ? null : iso(+m[3], k + 1, +m[1]); }
  if ((m = s.match(/^([a-z]{3})[a-z]*\.? (\d{1,2}),? (\d{2}|\d{4})$/i))) { const k = MONTHS.indexOf(m[1].toLowerCase()); return k < 0 ? null : iso(+m[3], k + 1, +m[2]); }
  if (/^\d{5}$/.test(s) && +s > 36000 && +s < 65000) return new Date(Date.UTC(1899, 11, 30) + +s * 864e5).toISOString().slice(0, 10);
  return null;
}

export interface Parsed { ok: boolean; nd: boolean; num: number | null; sf: number; presence?: 'present' | 'absent'; estimated?: boolean; inlineUnit?: string }
export function parseValue(raw: string, qualifier = ''): Parsed {
  const s = raw.trim();
  const base: Parsed = { ok: false, nd: false, num: null, sf: 3 };
  if (!s) return /^(u|nd)$/i.test(qualifier.trim()) ? { ...base, ok: true, nd: true } : base;
  if (/^(n\.?d\.?|non[- ]?detect(ed)?|not detected|none detected|b[dq]l|below (detection|mrl|mdl|rl).*|<\s*(mrl|mdl|rl|dl|pql))$/i.test(s)) return { ...base, ok: true, nd: true };
  if (/^(absent|negative|neg|a|satisfactory)$/i.test(s)) return { ...base, ok: true, nd: true, presence: 'absent' };
  if (/^(present|positive|pos|p|unsatisfactory)$/i.test(s)) return { ...base, ok: true, presence: 'present' };
  const m = s.match(/^(<=?|≤|less than)?\s*(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d*\.?\d+(?:e[+-]?\d+)?|\d+\.)\s*([a-z*µμ/ ]*)$/i);
  if (!m) return base;
  const tail = (m[3] ?? '').trim();
  const q = `${/^[uj*]{1,2}$/i.test(tail) ? tail : ''} ${qualifier}`.toUpperCase();
  const num = Number(m[2].replace(/,/g, ''));
  if (!Number.isFinite(num)) return base;
  if (tail && !/^[uj*]{1,2}$/i.test(tail)) {
    const u = parseUnit(tail).unit;
    if (!u || u === 'other') return base;
  }
  const nd = !!m[1] || /\bU\b/.test(q);
  return { ok: true, nd, num, sf: sigfigsOf(m[2]), estimated: /\bJ\b/.test(q) || undefined, inlineUnit: tail && !/^[uj*]{1,2}$/i.test(tail) ? tail : undefined };
}

let seq = 0;
export const newId = (p: string) => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`;

export interface RawRow { line?: number; name: string; result: string; unit: string; date: string; site: string; dl?: string; qualifier?: string }

/** Turn one row of text into a Result. Never throws; problems are left visible on the row. */
export function toResult(r: RawRow): Result {
  const id = matchName(r.name);
  const p = parseValue(r.result, r.qualifier);
  const pu = parseUnit(r.unit || p.inlineUnit || '');
  let unit: Unit | null = pu.unit;
  const contaminant = byId(id);
  const presenceItem = id === 'ecoli' || id === 'coliform';
  if (presenceItem) unit = 'P/A';
  let presence = p.presence;
  if (presenceItem && !presence && p.ok) presence = p.nd || p.num === 0 ? 'absent' : 'present';
  const asNO3 = id === 'nitrate' && (pu.as === 'NO3' || /as no3|-no3/i.test(r.name));
  const out: Result = {
    id: newId('r'), line: r.line, contaminantId: id, rawName: r.name.trim(), site: r.site.trim() || 'Not stated', date: parseDate(r.date), rawDate: r.date.trim(),
    rawValue: r.result.trim(), rawUnit: r.unit.trim() || p.inlineUnit || '', unit, nd: presenceItem ? presence === 'absent' : p.nd,
    reported: p.num, value: null, sigfigs: p.sf, presence: presenceItem ? presence : undefined, estimated: p.estimated, asNO3: asNO3 || undefined,
  };
  void contaminant;
  return revalue(out);
}

/** Recalculate the report-unit value after an edit to the unit, name or number. */
export function revalue(r: Result): Result {
  if (!r.contaminantId) return { ...r, value: r.reported };
  const t = targetUnit(r.contaminantId);
  if (t === 'P/A') return { ...r, value: r.presence === 'present' ? 1 : r.presence === 'absent' ? 0 : null };
  if (r.nd && r.reported === null) return { ...r, value: 0 };
  if (r.reported === null || !r.unit) return { ...r, value: null };
  let v = convert(r.reported, r.unit, t);
  if (v !== null && r.asNO3) v = Number((v * NO3_TO_N).toPrecision(6));
  return { ...r, value: v };
}

export function rowsFromTable(t: Table, map: Field[]): RawRow[] {
  const col = (f: Field) => map.indexOf(f);
  const get = (cells: string[], f: Field) => (col(f) >= 0 ? cells[col(f)] ?? '' : '');
  return t.rows.map(r => ({ line: r.line, name: get(r.cells, 'name'), result: get(r.cells, 'result'), unit: get(r.cells, 'unit'), date: get(r.cells, 'date'), site: get(r.cells, 'site'), dl: get(r.cells, 'limitOfDetection'), qualifier: get(r.cells, 'qualifier') }));
}

export interface ImportOutcome { results: Result[]; duplicates: { kept: Result; dropped: Result }[]; computed: Result[]; partial: { site: string; date: string | null; parent: string; missing: string[] }[]; skipped: Table['skipped'] }

const key = (r: Result) => `${r.contaminantId ?? r.rawName.toLowerCase()}|${r.site.toLowerCase()}|${r.date ?? r.rawDate}`;
const sameValue = (a: Result, b: Result) => a.nd === b.nd && (a.value === b.value || (a.value !== null && b.value !== null && Math.abs(a.value - b.value) < 1e-9 * Math.max(1, Math.abs(a.value))));

/** Drop exact repeats (same item, place, date and value once units are the same) against new and existing rows. */
export function dedupe(incoming: Result[], existing: Result[] = []) {
  const kept: Result[] = []; const duplicates: ImportOutcome['duplicates'] = [];
  for (const r of incoming) {
    const twin = [...existing, ...kept].find(k => key(k) === key(r) && sameValue(k, r));
    if (twin && r.date) duplicates.push({ kept: twin, dropped: r }); else kept.push(r);
  }
  return { kept, duplicates };
}

/** Add up parts (radium 226 + 228, the four THMs, the five HAAs) when the lab gave parts but no total. */
export function combineParts(rows: Result[]) {
  const computed: Result[] = []; const partial: ImportOutcome['partial'] = [];
  for (const parent of ['radium', 'tthm', 'haa5']) {
    const c = byId(parent)!; const need = c.components!;
    const groups = new Map<string, Result[]>();
    for (const r of rows) if (r.contaminantId?.startsWith('part:') && need.includes(r.contaminantId.slice(5))) {
      const k = `${r.site}|${r.date}`; groups.set(k, [...(groups.get(k) ?? []), r]);
    }
    for (const g of groups.values()) {
      if (rows.some(r => r.contaminantId === parent && r.site === g[0].site && r.date === g[0].date)) continue;
      const have = new Set(g.map(r => r.contaminantId!.slice(5)));
      const missing = need.filter(n => !have.has(n));
      if (missing.length || g.some(r => r.value === null)) { partial.push({ site: g[0].site, date: g[0].date, parent, missing }); continue; }
      const sum = clean(g.reduce((s, r) => s + (r.nd ? 0 : r.value!), 0));
      computed.push({
        id: newId('r'), contaminantId: parent, rawName: `${c.name} (added up from ${g.length} parts)`, site: g[0].site, date: g[0].date, rawDate: g[0].rawDate,
        rawValue: String(sum), rawUnit: c.ccrUnit, unit: c.ccrUnit, nd: g.every(r => r.nd), reported: sum, value: sum, sigfigs: Math.max(2, Math.min(...g.filter(r => !r.nd).map(r => r.sigfigs), 3)), computedFrom: g.map(r => r.id),
      });
    }
  }
  return { computed, partial };
}

export function importText(text: string, map?: Field[], existing: Result[] = []): ImportOutcome {
  const t = parseTable(text);
  const all = rowsFromTable(t, map ?? guessMapping(t)).map(toResult);
  const { kept, duplicates } = dedupe(all, existing);
  const { computed, partial } = combineParts(kept);
  return { results: [...kept, ...computed], duplicates, computed, partial, skipped: t.skipped };
}

export function problemWith(r: Result): string | null {
  if (r.excluded) return null;
  if (!r.contaminantId) return 'We do not recognize this name.';
  const t = targetUnit(r.contaminantId);
  if (t === 'P/A') return r.presence ? (r.date ? null : 'The sample date is missing or unreadable.') : 'Say whether bacteria were present or absent.';
  if (r.reported === null && !r.nd) return 'We could not read a number here.';
  if (!r.unit && !(r.nd && r.reported === null)) return 'No unit was given. Pick the one on the lab sheet.';
  if (r.value === null) return r.unit && r.unit !== 'other' && familyOf(r.unit) !== familyOf(t) ? `Reported in ${r.unit}, but the limit is in ${t}. These cannot be converted. Ask the lab for a result in ${t}.` : `The unit “${r.rawUnit}” was not recognized.`;
  if (!r.date) return 'The sample date is missing or unreadable.';
  return null;
}
export const isUnregulated = (id: string | null) => UNREGULATED.some(u => u.id === id);
