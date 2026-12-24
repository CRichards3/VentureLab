import { PALETTES } from '../engine/palettes';
import { TYPESETS } from '../engine/types';
import { SIZES, isSquare } from '../engine/units';
import { COMPS } from './index';
import { MAX_MARKERS, type Design, type FrameId, type Line, type MapView, type Marker, type MarkerStyle } from './design';
import { BASE } from './presets';

const STYLES: MarkerStyle[] = ['dot', 'ring', 'heart', 'house', 'dock', 'canoe', 'cross', 'none'], FRAME_IDS: FrameId[] = ['none', 'hairline', 'double', 'mat', 'neatline'], LINES: Line[] = ['title', 'subtitle', 'date', 'note', 'coords'];
const num = (v: unknown, lo: number, hi: number, or: number) => { const n = Number(v); return v !== null && v !== '' && Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : or; }, str = (v: unknown, max: number, or: string) => (typeof v === 'string' ? [...v.normalize('NFC').replace(/[\p{Cc}\p{Cf}]/gu, ' ')].slice(0, max).join('') : or), pick = <T,>(v: unknown, of: readonly T[], or: T) => (of.includes(v as T) ? (v as T) : or);
const point = (v: any, or: { lat: number; lon: number }) => ({ lat: num(v?.lat, -85, 85, or.lat), lon: num(v?.lon, -180, 180, or.lon) }), view = (v: any, or: MapView): MapView => ({ cx: num(v?.cx, -300000, 300000, or.cx), cy: num(v?.cy, -300000, 300000, or.cy), span: num(v?.span, 0, 400000, or.span), ...(v?.on === 'spot' ? { on: 'spot' as const } : {}) });
/** Makes any object safe to draw: unknown values fall back, numbers are kept in range, text is trimmed to length. Also reads designs saved by the first version. */
export function normaliseDesign(raw: Partial<Design> | Record<string, any>, base: Design = BASE): Design {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, any>, size = pick(r.size, SIZES.map(s => s.id), base.size), sq = isSquare(SIZES.find(s => s.id === size)!), spot = point(r.spot, base.spot), comp = pick(r.comp, COMPS.map(c => c.id), base.comp);
  const old = r.markers === undefined ? (r.marker === false ? [] : r.marker === true ? [{ ...spot, style: 'dot', label: '' }] : base.markers) : Array.isArray(r.markers) ? r.markers : [], markers: Marker[] = old.slice(0, MAX_MARKERS).map((m: any) => ({ ...point(m, spot), style: pick(m?.style, STYLES, 'dot'), label: str(m?.label, 40, '') }));
  const hide: Design['hide'] = {}; for (const l of LINES) if (r.hide?.[l]) hide[l] = true; const trio = (Array.isArray(r.trio) ? r.trio : base.trio) as any[], stops = Array.isArray(r.stops) ? r.stops : base.stops;
  return {
    comp, palette: pick(r.palette, PALETTES.map(p => p.id), base.palette), type: pick(r.type, TYPESETS.map(t => t.id), base.type), size, shape: sq ? 'square' : pick(r.shape, ['portrait', 'landscape'] as const, 'portrait'), frame: pick(r.frame, FRAME_IDS, 'none'), variant: str(r.variant, 20, ''),
    title: str(r.title, 90, base.title), subtitle: str(r.subtitle, 120, base.subtitle), date: str(r.date, 30, base.date), inscription: str(r.inscription, 160, base.inscription), hide,
    placeId: str(r.placeId, 80, base.placeId), view: view(r.view, base.view), spot, markers, crop: pick(r.crop, ['bleed', 'roundel', 'arch'] as const, base.crop), colourBy: pick(r.colourBy, ['bearing', 'distance', 'size'] as const, base.colourBy), heading: num(r.heading, -360, 360, base.heading), colourShift: Math.round(num(r.colourShift, 0, 5, 0)),
    terrainId: str(r.terrainId, 80, base.terrainId), tview: view(r.tview, base.tview), lakeId: str(r.lakeId, 80, base.lakeId), lview: view(r.lview, base.lview), unit: pick(r.unit, ['km', 'mi'] as const, base.unit), showRoute: r.showRoute ?? true,
    ...(r.sheet ? { sheet: { w: num(r.sheet.w, 40, 3000, 304.8), h: num(r.sheet.h, 40, 3000, 406.4) } } : {}),
    trio: [0, 1, 2].map(i => { const t = trio[i] ?? base.trio[i]; return { placeId: str(t.placeId, 80, base.trio[i].placeId), label: str(t.label, 60, ''), date: str(t.date, 30, ''), ...(t.spot ? { spot: point(t.spot, base.spot) } : {}) }; }) as Design['trio'],
    stops: stops.slice(0, 7).map((s: any) => ({ name: str(s?.name, 40, 'Stop'), country: str(s?.country, 60, ''), ...point(s, { lat: 0, lon: 0 }) })),
  };
}
