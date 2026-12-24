import { STYLES } from './render';
import { fitDurations, readingTime } from './timeline';
import { quantities, dimensions } from './units';
import type { Fact, Line, Photo, Project, RefId, Scene, SceneType } from './types';

/**
 * Facts in, scenes out. No model, no randomness: the same facts always give the same cut, and every line is
 * written from a fact's own words and linked to it.
 */
export const SCENE_NAMES: Record<SceneType, string> = { reveal: 'Reveal', number: 'One number', callouts: 'Callouts', scale: 'Size to scale', macro: 'Detail pan', variants: 'Side by side', box: 'In the box', offer: 'Price card' };
const NW = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
const ln = (slot: string, text: string, factIds: string[], sub?: string): Line => ({ id: '', slot, text, sub, factIds });
const base = (type: SceneType, photoIds: (string | undefined)[], lines: Line[], extra: Partial<Scene> = {}): Scene => ({ id: '', type, layout: 'a', duration: 2, transition: 'cut', photoIds: photoIds.filter((x): x is string => !!x), crop: { x: 0.5, y: 0.5, zoom: 1.1 }, lines, ...extra });
const by = (p: Project, k: Fact['kind']) => p.facts.filter((f) => f.kind === k && f.value.trim());
const heroOf = (p: Project) => p.photos.find((x) => x.role === 'hero') ?? p.photos.find((x) => x.cutout && x.role !== 'inbox') ?? p.photos[0];
const variantsOf = (p: Project): Photo[] => p.photos.filter((x) => x.role === 'variant' || (x.role === 'hero' && !x.altOf)).filter((x) => p.photos.some((y) => y.role === 'variant') || x.role === 'variant');
const short = (s: string, n: number) => s.trim().split(/\s+/).length <= n;

/** The number most worth a scene of its own: a tested or condition-bound figure first, then the longest unit story. */
export function headline(p: Project): Fact | undefined {
  const c = by(p, 'measure').filter((f) => quantities(f.value).some((q) => q.dim !== 'count') && short(f.value, 4)); const score = (f: Fact) => (f.condition ? 4 : 0) + (f.source ? 1 : 0) + (short(f.value, 2) ? 1 : 0); return c.map((f, i) => ({ f, s: score(f), i })).sort((a, b) => b.s - a.s || a.i - b.i)[0]?.f;
}
export function makeScene(type: SceneType, p: Project): Scene | null {
  const hero = heroOf(p), h = hero?.id; const name = p.product.name || 'Product';
  switch (type) {
    case 'reveal': { const f = by(p, 'feature')[0] ?? by(p, 'material')[0]; return base('reveal', [h], [ln('title', p.product.brand || name, ['name']), ...(f ? [ln('sub', f.value, [f.id])] : [])]); }
    case 'number': { const f = headline(p); if (!f) return null; return base('number', [h], [ln('figure', f.value, [f.id], f.label), ...(f.condition ? [ln('note', f.condition, [f.id])] : [])]); }
    case 'callouts': {
      const used = headline(p)?.id; const pool = [...by(p, 'measure'), ...by(p, 'material'), ...by(p, 'feature').slice(1)].filter((f) => short(f.value, 6)); const pinned = pool.filter((f) => hero?.pins?.[f.id]); const rest = pool.filter((f) => !pinned.includes(f) && f.id !== used); const pick = [...pinned, ...rest].slice(0, 3).sort((a, b) => (hero?.pins?.[a.id]?.y ?? 0.5) - (hero?.pins?.[b.id]?.y ?? 0.5)); if (pick.length < 2) return null; return base('callouts', [h], pick.map((f, i) => ln(`c${i + 1}`, f.value, [f.id], f.label)));
    }
    case 'scale': {
      const f = by(p, 'dimension').find((x) => dimensions(x.value).length > 0); if (!f) return null; const q = quantities(f.value).filter((x) => x.dim === 'length'); const mm = q[0]!.value; const u = q[0]!.unit || 'mm'; const num = (x: (typeof q)[0]) => `${x.raw.replace(/[^0-9.,]/g, '')} ${u}`; const ref: RefId = mm > 1200 ? 'a4' : mm > 330 ? 'can' : mm > 120 ? 'card' : 'tennis'; const rn = { card: 'Bank card, to scale', a4: 'A4 sheet, to scale', can: '330 ml can, to scale', tennis: 'Tennis ball, to scale' }[ref];
      return base('scale', [h], [ln('height', num(q[0]!), [f.id], 'Height'), ...(q[1] ? [ln('width', num(q[1]), [f.id], 'Width')] : []), ln('ref', rn, [`ref:${ref}`])], { ref });
    }
    case 'macro': { const ph = p.photos.find((x) => x.role === 'detail'); if (!ph) return null; const f = p.facts.find((x) => x.id === ph.factId) ?? by(p, 'material')[0]; return base('macro', [ph.id], f ? [ln('head', f.value, [f.id], f.label)] : [], { crop: { x: ph.focal.x, y: ph.focal.y, zoom: 1.1 } }); }
    case 'variants': { const v = variantsOf(p).slice(0, 4), f = by(p, 'variants')[0]; if (v.length < 2) return null; return base('variants', v.map((x) => x.id), [ln('title', `${NW[v.length]} ${f && /size/i.test(f.label) ? 'sizes' : 'colours'}`, f ? [f.id] : []), ...v.map((x, i) => ln(`v${i + 1}`, x.name, f ? [f.id] : []))]); }
    case 'box': { const it = by(p, 'inbox').slice(0, 4); if (it.length < 2) return null; return base('box', [h], [ln('title', 'In the box', []), ...it.map((f, i) => ln(`i${i + 1}`, f.value, [f.id]))]); }
    case 'offer': { const pr = by(p, 'price')[0], of = by(p, 'offer')[0]; return base('offer', [h], [ln('name', `${p.product.brand} ${p.product.name}`.trim(), ['name']), ...(pr ? [ln('price', pr.value, [pr.id])] : []), ...(of ? [ln('extra', of.value, [of.id])] : []), ln('cta', 'Shop now', [])]); }
  }
}
const ORDER: SceneType[] = ['reveal', 'number', 'callouts', 'macro', 'scale', 'variants', 'box', 'offer'];
/** What to drop first when a short ad cannot hold everything. */
const DROP: SceneType[] = ['macro', 'box', 'scale', 'variants', 'callouts', 'number'];

export function buildStoryboard(p: Project, target = 15): Scene[] {
  let sc = ORDER.map((t) => makeScene(t, p)).filter((s): s is Scene => !!s); const need = (l: Scene[]) => l.reduce((n, s) => n + Math.max(1.6, readingTime(s) * 0.85), 0);
  for (const d of DROP) { if (need(sc) <= target || sc.length <= 3) break; sc = sc.filter((s) => s.type !== d); }
  sc = sc.map((s, i) => ({ ...s, duration: Math.max(s.type === 'variants' ? 2 : 1.6, readingTime(s) * 0.85), transition: i ? STYLES[p.style].transition : 'cut' })); return number(fitDurations(sc, target));
}
export function number(sc: Scene[]): Scene[] { return sc.map((s, i) => { const id = s.id || `${s.type}-${i + 1}`; return { ...s, id, lines: s.lines.map((l) => ({ ...l, id: l.id || `${id}-${l.slot}` })) }; }); }

const KIND: [RegExp, Fact['kind']][] = [[/^(price|rrp|cost|sale price)\b/i, 'price'], [/\b(dimensions?|size|height|width|h ?[x×] ?w)\b/i, 'dimension'], [/\b(in the box|includes?|included|contents|box contents)\b/i, 'inbox'], [/\b(colou?rs?|sizes|variants|finishes)\b/i, 'variants'], [/\b(material|fabric|shell|made of|finish|coating|body)\b/i, 'material'], [/\b(offer|shipping|delivery|returns?|warranty|guarantee|discount)\b/i, 'offer']];
/** Turns a pasted spec sheet into facts, one per "Label: value" line. Lines it cannot read are handed back, not guessed at. */
export function parseSpec(text: string): { facts: Fact[]; skipped: string[] } {
  const facts: Fact[] = [], skipped: string[] = []; for (const rawLine of text.split(/\r?\n/)) {
    const l = rawLine.replace(/^[\s•*\-–·]+/, '').trim(); if (!l) continue; const m = l.match(/^([^:\t|]{2,40})\s*[:\t|]\s*(.+)$/); if (!m) { skipped.push(l); continue; } const label = m[1]!.trim(); let value = m[2]!.trim(); let condition: string | undefined; const c = value.match(/^(.*?)\s*\(([^)]*\d[^)]*)\)\s*$/); if (c) { value = c[1]!; condition = c[2]!; }
    const kind = KIND.find(([r]) => r.test(label))?.[1] ?? (quantities(value).length ? 'measure' : 'feature'); if (kind === 'inbox') { for (const it of value.split(/,|;/).map((s) => s.trim()).filter(Boolean)) facts.push({ id: '', kind, label: 'In the box', value: it[0]!.toUpperCase() + it.slice(1) }); } else facts.push({ id: '', kind, label, value, condition });
  } return { facts, skipped };
}
