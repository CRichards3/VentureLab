import type { FenceOption, FenceSpec, PriceBook } from '../engine/types';
import type { Layout } from '../engine/layout';
import { takeoff } from '../engine/takeoff';
import { defaultRates } from '../engine/book';
import { specFor, systemDef } from '../engine/systems';
import { emptySite, runFrom } from '../engine/jobs';
import { fmtFt } from '../engine/units';
import type { CatalogItem, Design, LeadLine, Supplier, YardStyle } from './model';

export interface EstLine { role: string; sku: string; name: string; unit: string; qty: number; cents: number | null; total: number | null; group: string; why: string[]; leftOut: boolean; inStock: boolean }
export type NoteLevel = 'stop' | 'check' | 'tip';
export interface Note { level: NoteLevel; code: string; text: string }
export interface Estimate { style: YardStyle; spec: FenceSpec; layout: Layout; lines: EstLine[]; subtotal: number; tax: number; delivery: number; total: number; feet: number; embedIn: number; missing: number; notes: Note[]; blocked: boolean }

/** The catalogue row for a role: the style's own line first, then the plain one. */
export function findItem(catalog: CatalogItem[], role: string, line?: string): CatalogItem | undefined {
  const rows = catalog.filter(c => c.role === role);
  return (line ? rows.find(c => c.line === line) : undefined) ?? rows.find(c => !c.line) ?? undefined;
}
export function bookFor(s: Supplier, st: YardStyle): PriceBook {
  const b: PriceBook = {};
  for (const role of new Set(s.catalog.map(c => c.role))) { const c = findItem(s.catalog, role, st.line); if (c) b[role] = { id: role, group: c.group, label: c.name, unit: c.unit, cents: c.cents, sample: s.sample }; }
  return b;
}
export const styleOf = (s: Supplier, id: string): YardStyle => s.styles.find(x => x.id === id && x.enabled) ?? s.styles.find(x => x.enabled) ?? s.styles[0]!;
export const heightFor = (st: YardStyle, h: number) => (st.heights.includes(h) ? h : st.heights.reduce((a, b) => (Math.abs(b - h) < Math.abs(a - h) ? b : a), st.heights[0]!));
export const specOf = (st: YardStyle, h: number): FenceSpec => specFor(st.systemId, { ...st.spec, heightFt: heightFor(st, h), orderDetail: true });
const GROUPS: Record<string, string> = { 'Posts and concrete': 'Posts and base', Fence: 'Fence', Gates: 'Gates' };

export function estimate(s: Supplier, d: Design, styleId = d.styleId): Estimate {
  const st = styleOf(s, styleId), spec = { ...specOf(st, d.heightFt), poolGate: d.pool }, site = { ...d.site, frostDepthIn: s.settings.frostDepthIn };
  const opt: FenceOption = { id: st.id, tier: '', title: st.name, blurb: st.blurb, enabled: true, spec, qtyOverrides: {} };
  const t = takeoff(site, opt, bookFor(s, st), defaultRates());
  const lines: EstLine[] = t.lines.filter(l => l.isMaterial).map(l => {
    const c = findItem(s.catalog, l.itemId, st.line), cents = c && c.cents > 0 ? c.cents : null;
    return { role: l.itemId, sku: c?.sku ?? '', name: c?.name ?? roleName(l.itemId), unit: l.unit, qty: l.qty, cents, total: cents === null ? null : Math.round(cents * l.qty), group: GROUPS[l.group] ?? l.group, why: l.why, leftOut: d.leaveOut.includes(l.itemId), inStock: c?.inStock ?? true };
  });
  const on = lines.filter(l => !l.leftOut), subtotal = on.reduce((a, l) => a + (l.total ?? 0), 0), x = s.settings;
  const tax = x.showTax ? Math.round((subtotal * x.taxPct) / 100) : 0;
  const delivery = x.delivery && subtotal > 0 && !(x.deliveryFreeOverCents > 0 && subtotal >= x.deliveryFreeOverCents) ? x.deliveryCents : 0;
  const feet = t.layout.fenceFt + t.layout.gateFt;
  const notes = notesFor(d, spec, t.issues, t.holeDepthIn);
  return { style: st, spec, layout: t.layout, lines, subtotal, tax, delivery, total: subtotal + tax, feet, embedIn: t.embedIn, missing: on.filter(l => l.cents === null).length, notes, blocked: notes.some(n => n.level === 'stop') || !t.layout.posts.length };
}
const roleName = (role: string) => role.replace(/^gl-\w+-(\d+)-(\d+)$/, 'Gate, $1 ft high, for a $2 ft opening').replace(/-/g, ' ');

/** Plain-language flags. "stop" means the list cannot be trusted yet; "check" means ask a person. */
function notesFor(d: Design, sp: FenceSpec, issues: { level: string; code: string; message: string }[], hole: number): Note[] {
  const n: Note[] = [], order = { stop: 0, check: 1, tip: 2 };
  for (const i of issues) {
    if (i.code === 'no-price' || i.code === 'zero-price' || i.code === 'empty') continue;
    const text = i.code === 'post-too-long' ? 'This fence needs longer posts than the yard stocks. Pick a lower fence, or ask the yard.' : i.code === 'step-gap' ? i.message.replace(' The proposal tells the customer.', '') : i.message;
    n.push({ level: i.level === 'error' ? 'stop' : 'check', code: i.code, text });
  }
  if (sp.heightFt > 6) n.push({ level: 'check', code: 'tall', text: 'Fences over 6 ft usually need a permit, and wind load matters. Have the yard or an engineer confirm the posts and footings.' });
  if (d.pool) {
    if (sp.kind === 'splitrail') n.push({ level: 'stop', code: 'pool-type', text: 'Split rail cannot be used around a pool. The gaps are far too wide. Pick another fence.' });
    else if (sp.heightFt < 4 || (sp.heightFt === 4 && d.site.runs.some(r => r.segments.some(s => s.slopePct !== 0)))) n.push({ level: 'stop', code: 'pool-height', text: 'A pool fence must stand at least 4 ft high all the way along, measured from outside. Pick a taller fence.' });
    if (sp.kind === 'chainlink') n.push({ level: 'check', code: 'pool-mesh', text: 'Many pool codes want smaller mesh than normal home chain link. Ask for pool mesh.' });
    if (sp.kind === 'wood' && sp.woodStyle === 'spaced') n.push({ level: 'check', code: 'pool-gap', text: 'Pool codes limit the gap between boards and where rails may sit, so children cannot climb. Ask before you buy this style for a pool.' });
    n.push({ level: 'check', code: 'pool', text: 'Fences around pools must meet a safety code: height, gaps, and a gate that opens away from the pool, then closes and latches itself. This list includes self-closing hinges and a pool latch, but only your building office can say the finished fence complies.' });
  }
  if (d.windy) n.push({ level: 'check', code: 'wind', text: `Open, windy ground needs more than the standard rule. Makers call for ${sp.kind === 'vinyl' ? 'closer posts, 36 in footings and stiffeners in the posts' : 'closer posts or deeper footings'}. The yard should confirm spacing and depth before you buy.` });
  if (d.wall) n.push({ level: 'check', code: 'wall', text: 'A fence on or near a retaining wall pushes on the wall. Many towns limit it, and it may need an engineer. Do not order posts until someone has looked at it.' });
  if (d.site.runs.some(r => r.segments.some(s => Math.abs(s.slopePct) >= 25))) n.push({ level: 'check', code: 'steep', text: 'One side is steep. Have someone look at the site before ordering.' });
  if (d.site.gates.some(g => g.kind === 'double' && g.opening >= 12)) n.push({ level: 'check', code: 'big-gate', text: 'Gates 12 ft and wider put a lot of load on their posts. Ask about heavier posts and deeper footings.' });
  n.push({ level: 'tip', code: '811', text: `Call 811 a few days before you dig. Holes here are ${hole} in deep. Marking public utility lines is free.` });
  n.push({ level: 'tip', code: 'line', text: 'Check your property line, permit rules and any HOA rules first. This plan does not check them.' });
  return n.sort((a, b) => order[a.level] - order[b.level]);
}
/** What each style would cost for this same yard, so people can compare. Null when something has no price. */
export const compareStyles = (s: Supplier, d: Design) => s.styles.filter(x => x.enabled).map(st => { const e = estimate(s, { ...d, leaveOut: d.leaveOut }, st.id); return { style: st, heightFt: e.spec.heightFt, subtotal: e.subtotal, missing: e.missing, blocked: e.blocked }; });

/** Runs a test yard through every offered fence, height and gate size and reports what the catalogue cannot price. */
export function catalogGaps(s: Supplier): { style: YardStyle; heightFt: number; role: string; name: string }[] {
  const out = new Map<string, { style: YardStyle; heightFt: number; role: string; name: string }>();
  const run = runFrom([{ len: 60 }, { len: 50, turn: 90 }, { len: 60, turn: 90 }]);
  const [a, b, c] = run.segments as [typeof run.segments[0], typeof run.segments[0], typeof run.segments[0]] as unknown as { id: string }[];
  const site = { ...emptySite(), frostDepthIn: 0, runs: [run], gates: [3, 4, 5].map((o, i) => ({ id: 'w' + i, segmentId: a!.id, offset: 6 + i * 16, opening: o, kind: 'walk' as const })).concat([10, 12].map((o, i) => ({ id: 'd' + i, segmentId: i ? c!.id : b!.id, offset: 12, opening: o, kind: 'double' as never }))) };
  for (const st of s.styles.filter(x => x.enabled)) for (const h of st.heights)
    for (const pool of [false, true]) for (const l of estimate(s, { v: 1, styleId: st.id, heightFt: h, site, house: null, pool, leaveOut: [], name: '' }).lines) if (l.cents === null && !out.has(l.role + (st.line ?? ''))) out.set(l.role + (st.line ?? ''), { style: st, heightFt: h, role: l.role, name: l.name });
  return [...out.values()];
}
/** A 100 ft straight test run with one 4 ft gate: used on the rules screen and for price-per-foot. */
export function testRun(s: Supplier, styleId: string, heightFt: number) {
  const r = runFrom([{ len: 100 }]);
  return estimate(s, { v: 1, styleId, heightFt, site: { ...emptySite(), runs: [r], gates: [{ id: 'g', segmentId: r.segments[0]!.id, offset: 48, opening: 4, kind: 'walk' }] }, house: null, pool: false, leaveOut: [], name: '' });
}
export const leadLines = (e: Estimate): LeadLine[] => e.lines.filter(l => !l.leftOut).map(l => ({ sku: l.sku, name: l.name, unit: l.unit, qty: l.qty, cents: l.cents, group: l.group }));
export const describeStyle = (e: Pick<Estimate, 'style' | 'spec'>) => `${e.style.name}, ${fmtFt(e.spec.heightFt)} high`;
/** Money shown the way the yard chose. */
export function priceText(s: Supplier, cents: number, money: (c: number, w?: boolean) => string): string {
  if (s.settings.priceMode === 'hidden') return 'Price on request';
  if (s.settings.priceMode === 'exact') return money(Math.round(cents / 100) * 100, true);
  const r = (c: number) => Math.round(c / 1000) * 1000, p = s.settings.rangePct / 100;
  return `${money(r(cents * (1 - p)), true)} to ${money(r(cents * (1 + p)), true)}`;
}
export const kindOf = (st: YardStyle) => systemDef(st.systemId).spec.kind;
