import { compose, compById, NeedsRoute, type Subject } from '../compositions';
import { BASE, SHOW, showDesign, spotView, DEFAULT_STOPS } from '../compositions/presets';
import type { CompId, Design, RouteInput } from '../compositions/design';
import { addData } from '../data/add';
import { NeedsData, parseRef, refId, type DataRef } from '../data/need';
import type { Scene } from '../engine/scene';
import { loadFonts } from '../fonts/load';
import { GpxError, MAX_GPX_BYTES, parseGpx } from '../engine/gpx';
import { buildTrack, trackCentre } from '../engine/track';
import { sampleText, type SampleId } from '../data/samples';
import { TERRAINS, terrainMeta } from '../data/terrain';
import { routeOnTerrain } from '../compositions/terrainkit';
import { PLACES } from '../data/places';
import { moveTo, spanFor } from '../order/place';
import type { LL } from '../engine/geo';

/** True when the page was opened through `npm start`, which can fetch any place. A plain file never asks the network for anything. */
export const hasServer = typeof document !== 'undefined' && !!document.querySelector('meta[name="hachure-server"]');
export interface LoadedRoute extends RouteInput { key: string; name: string; warnings: string[]; sampleId?: SampleId }
const samples = new Map<SampleId, LoadedRoute>();
export function sampleRoute(id: SampleId): LoadedRoute {
  let r = samples.get(id); if (!r) { const g = parseGpx(sampleText(id)); r = { key: `sample:${id}`, name: g.name, warnings: g.warnings, sample: true, sampleId: id, track: buildTrack(g.points) }; samples.set(id, r); } return r;
}
export async function readRouteFile(f: File): Promise<LoadedRoute> {
  if (f.size > MAX_GPX_BYTES) throw new GpxError('That file is over 40 MB. Export a single activity rather than the whole archive.');
  const text = await f.text(), g = parseGpx(text); let track; try { track = buildTrack(g.points); } catch (e) { throw new GpxError((e as Error).message); }
  // a sample saved from this page and dropped back in must keep its "invented" credit
  return { key: `file:${f.name}:${f.size}:${f.lastModified}`, name: g.name || f.name.replace(/\.gpx$/i, ''), warnings: g.warnings, sample: /Hachure sample generator/.test(text.slice(0, 600)), track };
}
export const terrainFor = (r: RouteInput) => TERRAINS.find(t => routeOnTerrain(t, r));

const cache = new Map<string, Scene>();
const usesRoute = (d: Design) => compById(d.comp).route === true;
export const designKey = (d: Design, r: LoadedRoute | null) => JSON.stringify(d) + '|' + (usesRoute(d) ? r?.key ?? '-' : '');
export function sceneFor(d: Design, r: LoadedRoute | null): Scene {
  loadFonts(); const k = designKey(d, r), hit = cache.get(k); if (hit) { cache.delete(k); cache.set(k, hit); return hit; }
  const s = compose(d, r); cache.set(k, s); if (cache.size > 30) cache.delete(cache.keys().next().value!); return s;
}
export const cachedScene = (d: Design, r: LoadedRoute | null) => cache.has(designKey(d, r));
export { NeedsRoute, NeedsData };

// ---- map data from the local server
const pending = new Map<string, Promise<void>>(), WHAT: Record<DataRef['kind'], string> = { place: 'the streets', buildings: 'every building', terrain: 'the ground', lake: 'the lake' };
export function fetchRef(ref: DataRef): Promise<void> {
  const id = refId(ref.kind, ref), on = pending.get(id); if (on) return on;
  const p = (async () => { const r = await fetch(`api/${ref.kind}?lat=${ref.lat.toFixed(5)}&lon=${ref.lon.toFixed(5)}&radius=${Math.round(ref.radius)}`).catch(() => { throw new Error('The local Hachure server has stopped. Start it again with “npm start”.'); }); if (!r.ok) throw new Error((await r.json().catch(() => null))?.error ?? 'That map could not be fetched.'); addData(await r.arrayBuffer()); })().finally(() => pending.delete(id)); pending.set(id, p); return p;
}
/** Draws a design, fetching what it needs as it goes. */
export async function sceneLive(d: Design, r: LoadedRoute | null, say: (s: string) => void = () => {}): Promise<Scene> {
  const asked = new Set<string>(); for (;;) { try { return sceneFor(d, r); } catch (e) { if (!(e instanceof NeedsData) || !hasServer) throw e; const id = refId(e.ref.kind, e.ref); if (asked.has(id) || asked.size > 12) throw new Error('The map arrived but this drawing cannot use it. Try a slightly different spot.'); asked.add(id); say(`Fetching ${WHAT[e.ref.kind]}`); await fetchRef(e.ref); say('Drawing'); await new Promise(q => setTimeout(q, 0)); } }
}
/** One drawing at a time, with a breath in between, so the page stays alive while many prints are made. */
let chain: Promise<unknown> = Promise.resolve();
export function enqueue<T>(job: () => T, cancelled: () => boolean): Promise<T | null> { const p = chain.then(() => new Promise(r => setTimeout(r, 12))).then(() => (cancelled() ? null : job())); chain = p.catch(() => {}); return p; }

export type Touched = Partial<Record<'title' | 'subtitle' | 'date' | 'inscription' | 'palette' | 'type' | 'trio' | 'place', boolean>>;
export const routeDate = (r: RouteInput) => (r.track.startEpoch ? new Date(r.track.startEpoch * 1000).toISOString().slice(0, 10) : '');
const words = (d: Partial<Design>) => ({ title: d.title ?? '', subtitle: d.subtitle ?? '', date: d.date ?? '', inscription: d.inscription ?? '' });
/** What to print when nobody has typed anything yet. */
export function wordsFor(name: string, region: string, r: LoadedRoute | null = null) { return { title: name || 'Right here', subtitle: region, date: r && !r.sample ? routeDate(r) : '', inscription: '' }; }
const untouched = (w: ReturnType<typeof words>, t: Touched, d: Design) => ({ title: t.title ? d.title : w.title, subtitle: t.subtitle ? d.subtitle : w.subtitle, date: t.date ? d.date : w.date, inscription: t.inscription ? d.inscription : w.inscription });

/** Takes the print to a new place, keeping what the person wrote. */
export function goTo(d: Design, at: LL, name: string, region: string, touched: Touched): Design { const n = moveTo(d, at); return { ...n, ...untouched(words(wordsFor(name, region)), touched, d) }; }

/** Switch drawing but keep everything the person has actually chosen. */
export function switchComp(d: Design, comp: CompId, touched: Touched, r: LoadedRoute | null): { design: Design; route: LoadedRoute | null; note: string } {
  const { design: s, sample } = showDesign(comp), subject = compById(comp).subject; let note = '', route = r;
  let next: Design = { ...s, size: d.size, shape: d.shape, frame: d.frame, hide: d.hide, unit: d.unit, palette: touched.palette ? d.palette : s.palette, type: touched.type ? d.type : s.type, trio: touched.trio ? d.trio : s.trio, stops: d.stops.length ? d.stops : DEFAULT_STOPS };
  let own = words(s); if (d.unit === BASE.unit) next.unit = s.unit;
  if (touched.place && ['place', 'terrain', 'lake'].includes(subject)) { const m = moveTo({ ...next, spot: s.spot, markers: d.markers.length ? d.markers : s.markers }, d.spot), kept = { ...m, markers: d.markers }; const id = subject === 'place' ? m.placeId : subject === 'terrain' ? m.terrainId : m.lakeId; if (!parseRef(id) || hasServer) { next = kept; own = { title: d.title, subtitle: d.subtitle, date: d.date, inscription: d.inscription }; } else note = 'Your place is not built into this page, so this drawing shows its sample. Start Hachure with “npm start” to draw anywhere.'; }
  if (subject === 'route' && (!route || (route.sample && sample && route.sampleId !== sample))) route = sampleRoute(sample!);
  if (subject === 'terrain' && !touched.place) { const mine = route && !route.sample ? terrainFor(route) : undefined; if (mine && usesRoute(next)) { next.terrainId = mine.id; next.tview = fitTerrain(mine.id, route!); own = words(wordsFor(route!.name, mine.region, route)); } else if (route?.sample || !route) route = sample ? sampleRoute(sample) : route; }
  if (subject === 'route' && route && !route.sample) own = words(wordsFor(route.name, '', route));
  return { design: { ...next, ...untouched(own, touched, d) }, route, note };
}
/** frame a route inside its terrain sheet, with room around it */
export function fitTerrain(id: string, r: RouteInput) {
  const t = terrainMeta(id), c = trackCentre(r.track), kx = 111319.49 * Math.cos((t.lat * Math.PI) / 180), ky = 111132.95, w = (r.track.bbox[2] - r.track.bbox[0]) * kx, h = (r.track.bbox[3] - r.track.bbox[1]) * ky;
  return { cx: (c.lon - t.lon) * kx, cy: (c.lat - t.lat) * ky - h * 0.1, span: Math.max(4200, Math.max(w * 1.7, h * 1.45)) };
}
/** Puts the ground under a person's own route: a built-in one if it fits, otherwise a fetched one. */
export function groundFor(d: Design, r: LoadedRoute): Design | null {
  const on = terrainFor(r); if (compById(d.comp).subject === 'terrain' && on) return { ...d, terrainId: on.id, tview: fitTerrain(on.id, r), spot: trackCentre(r.track), markers: [] }; if (!hasServer) return null;
  const c = trackCentre(r.track), kx = 111319.49 * Math.cos((c.lat * Math.PI) / 180), w = (r.track.bbox[2] - r.track.bbox[0]) * kx, h = (r.track.bbox[3] - r.track.bbox[1]) * 111132.95, m = moveTo({ ...d, markers: [] }, { lat: +c.lat.toFixed(5), lon: +c.lon.toFixed(5) }, Math.min(150000, Math.max(3000, w * 1.6, h * 1.35))); return { ...m, markers: [] };
}
export interface Occasion { id: string; label: string; comp: CompId; line: string; over?: Partial<Design> }
export const OCCASIONS: Occasion[] = [
  { id: 'cabin', label: 'A lake house', comp: 'ripple', line: 'The whole shore, with one small house on it' },
  { id: 'new-home', label: 'A new home', comp: 'doorstep', line: 'Every building within five minutes of the door' },
  { id: 'first-date', label: 'A first date', comp: 'homeward', line: 'One corner, and every way back to it' },
  { id: 'anniversary', label: 'An anniversary', comp: 'throughline', line: 'Met, engaged, married, joined by one street' },
  { id: 'marathon', label: 'A marathon', comp: 'curtain', line: 'Every hill and every split, standing up' },
  { id: 'hike', label: 'A hike', comp: 'strata', line: 'The ground you walked, cut from paper' },
  { id: 'trip', label: 'A trip', comp: 'oneline', line: 'All the legs as one line' },
];
export const subjectName: Record<Subject, string> = { lake: 'From a lake', place: 'From a street', trio: 'From two or three places', route: 'From a route', terrain: 'From the hills', trip: 'From a trip' };
export const placeName = (d: Design) => PLACES.find(p => p.id === d.placeId)?.name ?? '';
export { spotView, spanFor };
export { SHOW };
