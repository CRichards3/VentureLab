import type { Alternative, Bid, Fire, Item, Kind, Material, Project, Range, Seat, Side } from './types';
import { COST_BOOK, DEFAULT_GUIDANCE, DEFAULT_PREFS, DEFAULT_SITE, DEFAULT_SPECS, newId } from './defaults';
import { clamp } from './geometry';

export const toJson = (p: Project) => JSON.stringify({ app: 'backyard-studio', ...p }, null, 2);

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {});
const n = (v: unknown, d: number, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, lo, hi) : d);
const str = (v: unknown, d = '', max = 400) => (typeof v === 'string' ? v.slice(0, max) : d);
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
const one = <T extends string>(v: unknown, opts: readonly T[], d: T): T => (opts.includes(v as T) ? (v as T) : d);
const KINDS: readonly Kind[] = ['patio', 'path', 'lawn', 'bed', 'tree', 'firepit', 'dining', 'seating', 'pergola'];
const MATS: readonly Material[] = ['pavers', 'flagstone', 'concrete', 'gravel'];
const FIRES: readonly Fire[] = ['gas', 'portable', 'wood'];

/** Reads a saved file. Throws a message fit to show a person; repairs or drops anything odd inside an otherwise good file. */
export function fromJson(text: string): Project {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { throw new Error('That file is not readable as a Backyard Studio plan. Choose the .json file you saved from the Packet tab.'); }
  const r = obj(raw);
  if (!r.site || !Array.isArray(r.alternatives) || r.alternatives.length === 0) throw new Error('That JSON file does not contain a yard and at least one layout.');
  if (typeof r.version === 'number' && r.version > 1) throw new Error('That plan was saved by a newer version of Backyard Studio.');
  const s = obj(r.site), h = obj(s.house), f = obj(s.fences), fx = obj(s.facts), D = DEFAULT_SITE;
  const width = n(s.width, D.width, 10, 300), depth = n(s.depth, D.depth, 10, 300);
  const side = one<Side>(h.side, ['top', 'bottom', 'left', 'right'], 'top');
  const L = side === 'top' || side === 'bottom' ? width : depth, A = side === 'top' || side === 'bottom' ? depth : width;
  const start = n(h.start, 0, 0, L - 4), length = n(h.length, L, 4, L - start);
  const g = obj(r.guidance), gf = obj(g.fire), sp = obj(r.specs), pr = obj(r.prefs);
  const range = (v: unknown): Range | null => {
    const o = obj(v), a = n(o.low, NaN, 0, 1e7), b = n(o.likely, NaN, 0, 1e7), c = n(o.high, NaN, 0, 1e7);
    return [a, b, c].some(Number.isNaN) ? null : { low: a, likely: b, high: c };
  };
  const seen = new Set<string>();
  const item = (v: unknown): Item | null => {
    const o = obj(v);
    if (!KINDS.includes(o.kind as Kind)) return null;
    const kind = o.kind as Kind;
    let id = str(o.id, '', 60) || newId();
    if (seen.has(id)) id = newId();
    seen.add(id);
    const it: Item = { id, kind, shape: one(o.shape, ['rect', 'ellipse'] as const, 'rect'), x: n(o.x, width / 2, -50, width + 50), y: n(o.y, depth / 2, -50, depth + 50), w: n(o.w, 4, 0.5, 300), h: n(o.h, 4, 0.5, 300), rot: n(o.rot, 0, -3600, 3600) };
    if (kind === 'patio' || kind === 'path') it.material = one(o.material, MATS, 'pavers');
    if (kind === 'firepit') it.fire = one(o.fire, FIRES, 'gas');
    if (kind === 'seating') it.seat = one<Seat>(o.seat, ['chair', 'sofa', 'bench'], 'chair');
    if (kind === 'dining') it.seats = Math.round(n(o.seats, 4, 2, 12));
    if (o.existing === true) it.existing = true;
    if (o.group) it.group = str(o.group, '', 60);
    if (o.note) it.note = str(o.note);
    return it;
  };
  const alternatives: Alternative[] = r.alternatives.slice(0, 12).map((a, i) => {
    seen.clear();
    const o = obj(a);
    return { id: str(o.id, '', 60) || newId('a'), name: str(o.name, `Option ${String.fromCharCode(65 + i)}`, 60), items: (Array.isArray(o.items) ? o.items : []).slice(0, 300).map(item).filter((x): x is Item => !!x), notes: (Array.isArray(o.notes) ? o.notes : []).slice(0, 20).map((x) => str(x)) };
  });
  const costs: Project['costs'] = {};
  for (const c of COST_BOOK) { const v = range(obj(r.costs)[c.key]); if (v) costs[c.key] = v; }
  const fire = (k: Fire) => { const o = obj(gf[k]), d = DEFAULT_GUIDANCE.fire[k]; return { structure: n(o.structure, d.structure, 0, 100), fence: n(o.fence, d.fence, 0, 100), overhead: n(o.overhead, d.overhead, 0, 100), seat: n(o.seat, d.seat, 0, 30) }; };
  const specs = { ...DEFAULT_SPECS };
  for (const k of Object.keys(specs) as (keyof typeof specs)[]) specs[k] = n(sp[k], specs[k], k === 'compaction' || k === 'sqftPerPlant' ? 0.5 : 0, 100);
  const bids: Bid[] = (Array.isArray(r.bids) ? r.bids : []).slice(0, 6).map((b) => {
    const o = obj(b), prices: Bid['prices'] = {}, answers: Bid['answers'] = {};
    for (const [k, v] of Object.entries(obj(o.prices)).slice(0, 400)) if (typeof v === 'number' && Number.isFinite(v)) prices[k] = v;
    for (const [k, v] of Object.entries(obj(o.answers)).slice(0, 40)) answers[k] = str(v);
    return { id: str(o.id, '', 60) || newId('b'), name: str(o.name, 'Bidder', 60), prices, extras: n(o.extras, 0, 0, 1e7), answers };
  });
  return {
    version: 1, name: str(r.name, 'My backyard', 80),
    site: {
      width, depth,
      house: { side, start, length, projection: n(h.projection, 0, 0, A - 5), door: n(h.door, length / 2, 0, length) },
      fences: { top: bool(f.top, false), right: bool(f.right, true), bottom: bool(f.bottom, true), left: bool(f.left, true) },
      northDeg: n(s.northDeg, 0, -360, 360),
      facts: { gateWidthIn: typeof fx.gateWidthIn === 'number' ? n(fx.gateWidthIn, 36, 12, 400) : null, existingSurface: str(fx.existingSurface), slope: str(fx.slope), drainage: str(fx.drainage), utilities: str(fx.utilities), hoa: str(fx.hoa), notes: str(fx.notes, '', 1500) },
    },
    prefs: { budget: n(pr.budget, DEFAULT_PREFS.budget, 0, 1e7), diners: ([0, 4, 6, 8] as const).find((d) => d === pr.diners) ?? 6, fire: one(pr.fire, ['none', ...FIRES] as const, 'gas'), loungeSeats: Math.round(n(pr.loungeSeats, 4, 0, 8)), surface: one(pr.surface, MATS, 'pavers'), planting: one(pr.planting, ['light', 'medium', 'full'] as const, 'medium') },
    guidance: { walkway: n(g.walkway, 3, 1, 10), chairPull: n(g.chairPull, 3, 1, 8), fire: { gas: fire('gas'), portable: fire('portable'), wood: fire('wood') } },
    specs, costs,
    allowances: (Array.isArray(r.allowances) ? r.allowances : []).slice(0, 30).flatMap((a) => { const v = range(a), o = obj(a); return v ? [{ id: str(o.id, '', 60) || newId('l'), label: str(o.label, 'Allowance', 80), ...v }] : []; }),
    contingencyPct: n(r.contingencyPct, 10, 0, 100), includeFurniture: bool(r.includeFurniture, true),
    alternatives, activeId: alternatives.some((a) => a.id === r.activeId) ? (r.activeId as string) : alternatives[0].id, bids,
  };
}
