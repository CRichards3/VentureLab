import { DIRS } from './directions/meta';
import { rng } from './rng';
import type { Brief, Item, Look, Photo, Point, Project, Scene, SceneType, Spec } from './types';

/** "24 hours" -> 24 + hours. Text that is not mostly a measurement returns null. */
export function measure(v: string): { value: string; unit: string } | null { const m = v.trim().match(/^([<>≈~±]?\s?\d[\d.,/]*(?:\s?(?:–|-|to|x|×)\s?\d[\d.,/]*)*)\s*(.*)$/i); if (!m) return null; const unit = m[2].trim(); if (unit.length > 16 || m[1].length > 11 || unit.split(/\s+/).length > 3) return null; return { value: m[1].replace(/\s?(-|to)\s?(?=\d)/i, '–').trim(), unit }; }
const words = (s: string[]) => s.join(' ').split(/\s+/).filter(Boolean).length;
export const readTime = (s: Scene) => 0.65 + 0.17 * words([s.text.kicker, s.text.title, s.text.body, s.text.value, s.text.unit, s.text.note, s.text.price, s.text.cta, ...s.items.flatMap((i) => [i.text, i.sub])].filter(Boolean) as string[]);
export const secs = (s: Scene, bpm: number) => (s.beats * 60) / bpm;
const share: Record<SceneType, number> = { hero: 1.05, feature: 1.35, number: 0.9, detail: 0.85, views: 1, lifestyle: 0.95, offer: 1.25 };
const least: Record<SceneType, number> = { hero: 1.9, feature: 2.6, number: 1.8, detail: 1.8, views: 2.3, lifestyle: 1.9, offer: 2.6 };

/**
 * Facts in, storyboard out. Fixed rules, no guessing: a scene appears only when the seller has supplied what it needs,
 * and every word on screen is copied from the brief. `seed` changes the order, the framing and which facts lead.
 */
export function compose(brief: Brief, photos: Photo[], look: Look): Scene[] {
  const r = rng(look.seed + 11), dir = DIRS[look.direction], T = look.duration; const pick = <X>(a: X[], n = 0) => a[n % Math.max(1, a.length)];
  const hero = photos.find((p) => p.role === 'hero') ?? photos.find((p) => p.cutout) ?? photos[0]; if (!hero) return [];
  const cut = photos.filter((p) => p.cutout), angles = [hero, ...cut.filter((p) => p !== hero && p.role === 'angle')], variants = photos.filter((p) => p.role === 'variant'), details = photos.filter((p) => p.role === 'detail'), life = photos.filter((p) => p.role === 'lifestyle');
  const nums = brief.specs.map((s) => ({ s, m: measure(s.value) })).filter((x): x is { s: Spec; m: { value: string; unit: string } } => !!x.m), pts = brief.points.filter((p) => p.text.trim());
  const spin = <X>(a: X[]) => { if (a.length < 2 || look.seed === 1) return a; const k = Math.floor(r() * a.length); return [...a.slice(k), ...a.slice(0, k)]; };
  const P = spin(pts), N = spin(nums), D = spin(details), V = () => Math.floor(r() * 3), item = (p: Point): Item => ({ text: p.text, sub: p.sub || undefined, pin: p.pin && { x: p.pin.x, y: p.pin.y }, photoId: p.pin?.photoId });
  /** Points are grouped by the photo they were pinned on, so words and pictures always show the same thing. */
  const pinOn = (p: Point) => (p.pin && photos.some((x) => x.id === p.pin!.photoId) ? p.pin.photoId : undefined), tally = (id: string) => P.filter((p) => pinOn(p) === id).length, lead = P.map(pinOn).filter((x): x is string => !!x).reduce((a, b) => (tally(b) > tally(a) ? b : a), hero.id);
  const groups: { photo: string; list: Point[] }[] = []; const near = P.filter((p) => !pinOn(p) || pinOn(p) === lead); for (let i = 0; i < near.length; i += 3) groups.push({ photo: lead, list: near.slice(i, i + 3) }); for (const id of new Set(P.map(pinOn))) if (id && id !== lead) groups.push({ photo: id, list: P.filter((p) => pinOn(p) === id).slice(0, 3) });
  let id = 0; const mk = (type: SceneType, photoIds: string[], text: Scene['text'], items: Item[] = []): Scene => ({ id: `${type}-${++id}`, type, beats: 4, variant: look.seed === 1 ? 0 : V(), photoIds, text, items });
  const start = mk('hero', [hero.id], { kicker: brief.brand, title: brief.name || brief.brand || 'Your product', body: brief.tagline });
  const end = mk('offer', [(variants.length > 1 ? pick(variants, Math.floor(r() * variants.length)) : hero).id, ...(look.logo ? ['@logo'] : [])], { kicker: brief.brand, title: brief.name, price: brief.price, was: brief.was, note: brief.offer, cta: brief.cta, url: brief.url });
  // candidates in order of how much they usually earn their place
  const mid: Scene[] = []; const at = (i: number) => angles[i % angles.length].id; let a = 1;
  if (groups[0] && P.length > 1) mid.push(mk('feature', [groups[0].photo], {}, groups[0].list.map(item)));
  if (N[0]) mid.push(mk('number', [at(a++)], { value: N[0].m.value, unit: N[0].m.unit, title: N[0].s.label, note: N[0].s.note }));
  if (D[0]) mid.push(mk('detail', [D[0].id], { title: D[0].label || (P.length === 1 ? P[0].text : ''), body: undefined }));
  if (variants.length > 1) mid.push(mk('views', variants.slice(0, 5).map((v) => v.id), { title: variants.length === 2 ? 'Two colours' : variants.length === 3 ? 'Three colours' : `${variants.length} colours` }, variants.slice(0, 5).map((v) => ({ text: v.label || v.name }))));
  else if (angles.length > 2) mid.push(mk('views', angles.slice(0, 4).map((v) => v.id), { title: brief.tagline && brief.tagline !== start.text.body ? brief.tagline : brief.name }, []));
  if (life[0]) mid.push(mk('lifestyle', [life[0].id, hero.id], { title: life[0].label || '' }));
  if (N[1]) mid.push(mk('number', [at(a++)], { value: N[1].m.value, unit: N[1].m.unit, title: N[1].s.label, note: N[1].s.note }));
  if (D[1]) mid.push(mk('detail', [D[1].id], { title: D[1].label || '' }));
  for (const g of groups.slice(1, 3)) mid.push(mk('feature', [g.photo], {}, g.list.map(item)));
  if (life[1]) mid.push(mk('lifestyle', [life[1].id, hero.id], { title: life[1].label || '' })); if (N[2]) mid.push(mk('number', [at(a++)], { value: N[2].m.value, unit: N[2].m.unit, title: N[2].s.label, note: N[2].s.note }));
  if (!mid.length && P[0]) mid.push(mk('feature', [groups[0].photo], {}, groups[0].list.map(item)));
  const quick = dir.pace, budget = T - 0; let list = [start, end], used = need(start) + need(end); function need(s: Scene) { return Math.max(least[s.type] * quick, Math.min(3.3, readTime(s) * quick)); }
  const chosen: Scene[] = []; for (const m of mid) { if (used + need(m) > budget + 0.25) continue; chosen.push(m); used += need(m); }
  if (look.seed !== 1 && chosen.length > 2) { for (let i = chosen.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [chosen[i], chosen[j]] = [chosen[j], chosen[i]]; } }
  // never two of the same kind in a row
  for (let i = 1; i < chosen.length; i++) if (chosen[i].type === chosen[i - 1].type) { const j = chosen.findIndex((c, k) => k > i && c.type !== chosen[i].type); if (j > 0) [chosen[i], chosen[j]] = [chosen[j], chosen[i]]; }
  list = [start, ...chosen, end]; const bpb = 60 / dir.bpm, total = Math.round(T / bpb), w = list.map((s) => Math.max(need(s), share[s.type] * 1.6)), sum = w.reduce((x, y) => x + y, 0); let left = total;
  list.forEach((s, i) => { s.beats = Math.max(2, Math.round((w[i] / sum) * total)); left -= s.beats; }); for (let g = 0; left !== 0 && g < 60; g++) { const i = left > 0 ? (g % 2 ? list.length - 1 : g % list.length) : list.reduce((b, s, k) => (s.beats * bpb - need(s) > list[b].beats * bpb - need(list[b]) ? k : b), 0); list[i].beats += Math.sign(left); left -= Math.sign(left); }
  return list;
}
export const emptyBrief = (): Brief => ({ brand: '', name: '', tagline: '', description: '', price: '', cta: 'Shop now', points: [], specs: [] });
export const recompose = (p: Project): Project => ({ ...p, scenes: compose(p.brief, p.photos, p.look) });
export interface Span { scene: Scene; start: number; dur: number }
export function spans(scenes: Scene[], bpm: number): Span[] { let t = 0; return scenes.map((scene) => { const dur = secs(scene, bpm), s = { scene, start: t, dur }; t += dur; return s; }); }
/** When a scene looks finished, for stills. Features and views come one after another, so the last is only complete just before the cut. */
export const stillAt = (s: Span) => s.start + (s.scene.type === 'feature' || s.scene.type === 'views' ? Math.max(s.dur * 0.78, s.dur - 0.2) : s.dur * 0.78);
export const length = (scenes: Scene[], bpm: number) => scenes.reduce((t, s) => t + secs(s, bpm), 0);
