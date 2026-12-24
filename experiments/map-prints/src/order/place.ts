/** Moves a design to another place, and asks for a map wide enough for what the sheet shows. Works on plain designs, in the page and on the command line. */
import { compById } from '../compositions';
import type { CompId, Design, Marker } from '../compositions/design';
import { parseRef, refId, type DataKind } from '../data/need';
import { PLACES } from '../data/places';
import { LAKES } from '../data/lakes';
import { TERRAINS } from '../data/terrain';
import { haversine, localFrame, type LL } from '../engine/geo';
import { sheet } from '../engine/units';

/** metres from the middle of the map to its edge that this drawing needs for a given span */
export function radiusFor(d: Pick<Design, 'comp' | 'size' | 'shape'>, span: number): number {
  const s = sheet(d.size, d.shape), long = Math.max(s.w, s.h) / Math.min(s.w, s.h), half = span * long * 0.5 * 1.22, least = d.comp === 'nightflight' ? 6500 : d.comp === 'homeward' ? span * 1.05 : d.comp === 'overlap' || d.comp === 'throughline' ? 3000 : 1500;
  const r = Math.max(half, least), q = r < 10000 ? 500 : r < 40000 ? 1000 : 5000; return Math.min(200000, Math.ceil(r / q) * q);
}
export const refAt = (kind: DataKind, p: LL, radius: number) => refId(kind, { lat: p.lat, lon: p.lon, radius });
const TERRAIN_SPAN: Partial<Record<CompId, number>> = { relief: 15000, ferry: 24000, outlook: 30000 };
/** default width of the picture when a drawing is taken somewhere new, metres */
export const spanFor: Partial<Record<CompId, number>> = { doorstep: 1500, lamplight: 1500, homeward: 3300, fineline: 5200, blockwork: 5000, nightflight: 5200, lettered: 5000, surveyor: 5000, tideline: 9000, strata: 9000, hachure: 11000, ...TERRAIN_SPAN };

/** Same drawing, same words, different spot. Markers keep their offsets when there are several; a single one lands on the spot. */
export function moveTo(d: Design, at: LL, span?: number): Design {
  const subject = compById(d.comp).subject, f0 = localFrame(d.spot), f1 = localFrame(at), markers: Marker[] = d.markers.length === 1 ? [{ ...d.markers[0], lat: at.lat, lon: at.lon }] : d.markers.map(m => { const [x, y] = f0.fwd(m); return Math.hypot(x, y) < 50000 ? { ...m, ...f1.inv(x, y) } : { ...m, lat: at.lat, lon: at.lon }; }), n = { ...d, spot: { lat: at.lat, lon: at.lon }, markers };
  if (subject === 'lake') { const known = !span && LAKES.find(l => haversine(l, at) < 9000); n.lakeId = known ? known.id : refAt('lake', at, 3000); n.lview = { cx: 0, cy: 0, span: span ?? d.lview.span, ...((span ?? d.lview.span) || d.variant === 'hills' ? { on: 'spot' as const } : {}) }; }
  else if (subject === 'terrain') { const s = span ?? (d.tview.span || spanFor[d.comp]!); n.tview = { cx: 0, cy: 0, span: s }; n.terrainId = refAt('terrain', at, radiusFor(d, s)); }
  else if (subject === 'place') { const s = span ?? (d.view.span || spanFor[d.comp]!), near = PLACES.find(p => { const [x, y] = localFrame(p).fwd(at); return Math.abs(x) < p.hx - s * 0.6 && Math.abs(y) < p.hy - s * 0.75; }); if (near) { const [x, y] = localFrame(near).fwd(at); n.placeId = near.id; n.view = { cx: x, cy: y, span: s }; } else { n.placeId = refAt('place', at, radiusFor(d, s)); n.view = { cx: 0, cy: 0, span: s }; } }
  return n;
}
/** After panning or zooming: if the sheet now shows ground outside the map that was fetched, ask for a wider one around the new middle. Built-in places cannot grow, unless `free` says any place can be fetched. */
export function widen(d: Design, free: boolean): Design {
  const subject = compById(d.comp).subject; if (subject !== 'place' && subject !== 'terrain') return d; const kind = subject, id = subject === 'place' ? d.placeId : d.terrainId, v = subject === 'place' ? d.view : d.tview, ref = parseRef(id), baked = ref ? null : (subject === 'place' ? PLACES : TERRAINS).find(p => p.id === id); const c = ref ? { ...ref, hx: ref.radius, hy: ref.radius } : baked; if (!c || !free) return d;
  const s = sheet(d.size, d.shape), k = v.span / Math.min(s.w, s.h), hw = (s.w / 2 + 7) * k, up = (s.h * 0.5 + 7) * k; if (Math.abs(v.cx) + hw <= c.hx && Math.abs(v.cy) + up <= c.hy) return d;
  const mid = localFrame(c).inv(v.cx, v.cy), at = { lat: +mid.lat.toFixed(4), lon: +mid.lon.toFixed(4) }, id2 = refAt(kind, at, radiusFor(d, v.span)), nv = { cx: 0, cy: 0, span: v.span }; return subject === 'place' ? { ...d, placeId: id2, view: nv } : { ...d, terrainId: id2, tview: nv };
}
