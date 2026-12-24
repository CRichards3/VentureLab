import { compose, compById, NeedsRoute, type Subject } from '../compositions';
import { BASE, SHOW, showDesign, spotView, TERRAIN_VIEW, DEFAULT_STOPS } from '../compositions/presets';
import type { CompId, Design, RouteInput } from '../compositions/design';
import type { Scene } from '../engine/scene';
import { loadFonts } from '../fonts/load';
import { GpxError, MAX_GPX_BYTES, parseGpx } from '../engine/gpx';
import { buildTrack, trackCentre } from '../engine/track';
import { sampleText, type SampleId } from '../data/samples';
import { TERRAINS } from '../data/terrain';
import { routeOnTerrain } from '../compositions/terrainkit';
import { PLACES } from '../data/places';

export interface LoadedRoute extends RouteInput { key: string; name: string; warnings: string[]; sampleId?: SampleId }
const samples = new Map<SampleId, LoadedRoute>();
export function sampleRoute(id: SampleId): LoadedRoute {
  let r = samples.get(id); if (!r) { const g = parseGpx(sampleText(id)); r = { key: `sample:${id}`, name: g.name, warnings: g.warnings, sample: true, sampleId: id, track: buildTrack(g.points) }; samples.set(id, r); } return r;
}
export async function readRouteFile(f: File): Promise<LoadedRoute> {
  if (f.size > MAX_GPX_BYTES) throw new GpxError('That file is over 40 MB. Export a single activity rather than the whole archive.');
  const g = parseGpx(await f.text()); let track; try { track = buildTrack(g.points); } catch (e) { throw new GpxError((e as Error).message); }
  // a sample saved from this page and dropped back in must keep its "invented" credit
  const sample = /Hachure sample generator/.test((await f.slice(0, 600).text()));
  return { key: `file:${f.name}:${f.size}:${f.lastModified}`, name: g.name || f.name.replace(/\.gpx$/i, ''), warnings: g.warnings, sample, track };
}
export const terrainFor = (r: RouteInput) => TERRAINS.find(t => routeOnTerrain(t, r));

const cache = new Map<string, Scene>();
export const designKey = (d: Design, r: LoadedRoute | null) => JSON.stringify(d) + '|' + (['route', 'terrain'].includes(compById(d.comp).subject) ? r?.key ?? '-' : '');
export function sceneFor(d: Design, r: LoadedRoute | null): Scene {
  loadFonts(); const k = designKey(d, r), hit = cache.get(k); if (hit) { cache.delete(k); cache.set(k, hit); return hit; }
  const s = compose(d, r); cache.set(k, s); if (cache.size > 26) cache.delete(cache.keys().next().value!); return s;
}
export const cachedScene = (d: Design, r: LoadedRoute | null) => cache.has(designKey(d, r));
export { NeedsRoute };

/** One drawing at a time, with a breath in between, so the page stays alive while nine prints are made. */
let chain: Promise<unknown> = Promise.resolve();
export function enqueue<T>(job: () => T, cancelled: () => boolean): Promise<T | null> { const p = chain.then(() => new Promise(r => setTimeout(r, 12))).then(() => (cancelled() ? null : job())); chain = p.catch(() => {}); return p; }

export type Touched = Partial<Record<'title' | 'subtitle' | 'date' | 'inscription' | 'palette' | 'type' | 'trio', boolean>>;
/** What "Barcelona" or "Mount Rainier" should say when nobody has typed anything yet. */
export function autoWords(d: Design, r: LoadedRoute | null): Pick<Design, 'title' | 'subtitle' | 'date'> {
  const show = { ...BASE, ...SHOW[d.comp] }, s = compById(d.comp).subject;
  if (s === 'place') { const p = PLACES.find(q => q.id === d.placeId)!; if (d.placeId === show.placeId) return show; return { title: d.comp === 'nightflight' ? `The night in ${p.name}` : p.name, subtitle: d.comp === 'nightflight' ? p.spotName : p.region, date: d.comp === 'nightflight' ? show.date : '' }; }
  if (s === 'terrain') { const t = TERRAINS.find(q => q.id === d.terrainId)!; if (d.terrainId === show.terrainId && (!r || r.sample)) return show; return { title: r && !r.sample && routeOnTerrain(t, r) ? r.name : t.name, subtitle: t.region, date: r && routeOnTerrain(t, r) ? routeDate(r) : '' }; }
  if (s === 'route' && r && r.key !== `sample:${SHOW[d.comp].sample}`) return { title: r.name.replace(/ \(sample\)$/, ''), subtitle: '', date: routeDate(r) };
  return show;
}
export const routeDate = (r: RouteInput) => (r.track.startEpoch ? new Date(r.track.startEpoch * 1000).toISOString().slice(0, 10) : '');

/** Switch composition but keep everything the person has actually chosen. */
export function switchComp(d: Design, comp: CompId, touched: Touched, r: LoadedRoute | null): { design: Design; route: LoadedRoute | null } {
  const { design: s, sample } = showDesign(comp), subject = compById(comp).subject, was = compById(d.comp).subject; const next: Design = { ...d, comp, heading: s.heading };
  if (!touched.palette) next.palette = s.palette; if (!touched.type) next.type = s.type; let route = r;
  if (subject === 'place' && was !== 'place') { next.view = d.placeId === s.placeId ? s.view : spotView(d.placeId, 5000); }
  if (subject === 'place' && was === 'place' && !touched.title && !touched.subtitle && (d.placeId === { ...BASE, ...SHOW[d.comp] }.placeId)) { next.placeId = s.placeId; next.spot = s.spot; next.view = s.view; next.marker = s.marker; }
  if (subject === 'trio') { next.view = { ...d.view, span: was === 'trio' ? d.view.span : s.view.span }; if (!touched.trio) next.trio = s.trio; }
  if (subject === 'route' && (!route || (route.sample && route.sampleId !== sample))) route = sampleRoute(sample!);
  if (subject === 'terrain') {
    const own = route && !route.sample ? terrainFor(route) : undefined;
    if (own) { next.terrainId = own.id; next.tview = fitTerrain(own.id, route!); } else if (!route || route.sample) { next.terrainId = s.terrainId; next.tview = s.tview; route = sample ? sampleRoute(sample) : route; } else { next.terrainId = s.terrainId; next.tview = s.tview; }
  }
  if (subject === 'trip' && !next.stops.length) next.stops = DEFAULT_STOPS;
  const w = autoWords(next, route); if (!touched.title) next.title = w.title; if (!touched.subtitle) next.subtitle = w.subtitle; if (!touched.date) next.date = w.date; if (!touched.inscription) next.inscription = '';
  return { design: next, route };
}
/** frame a route inside its terrain sheet, with room around it */
export function fitTerrain(id: string, r: RouteInput) {
  const t = TERRAINS.find(q => q.id === id)!, c = trackCentre(r.track), kx = 111319.49 * Math.cos((t.lat * Math.PI) / 180), ky = 111132.95, w = (r.track.bbox[2] - r.track.bbox[0]) * kx, h = (r.track.bbox[3] - r.track.bbox[1]) * ky;
  return { cx: (c.lon - t.lon) * kx, cy: (c.lat - t.lat) * ky - h * 0.1, span: Math.max(4200, Math.min(TERRAIN_VIEW[id].span, Math.max(w * 1.7, h * 1.45))) };
}
export interface Occasion { id: string; label: string; comp: CompId; line: string; over?: Partial<Design> }
export const OCCASIONS: Occasion[] = [
  { id: 'first-date', label: 'A first date', comp: 'nightflight', line: 'The streets at night, with the right moon' },
  { id: 'wedding', label: 'A wedding', comp: 'overlap', line: 'Your place, their place, and the one you share' },
  { id: 'hometown', label: 'A hometown', comp: 'lettered', line: 'The name, with the town inside it' },
  { id: 'marathon', label: 'A marathon', comp: 'curtain', line: 'Every hill and every split, standing up' },
  { id: 'hike', label: 'A hike', comp: 'strata', line: 'The ground you walked, cut from paper' },
  { id: 'trip', label: 'A trip', comp: 'oneline', line: 'All the legs as one line' },
];
export const subjectName: Record<Subject, string> = { place: 'From a place', trio: 'From two places', route: 'From a route', terrain: 'From a hike', trip: 'From a trip' };
