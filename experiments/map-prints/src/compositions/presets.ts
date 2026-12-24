import { PLACES } from '../data/places';
import type { City } from '../data/world';
import type { CompId, Design, Marker, MarkerStyle } from './design';
import type { LL } from '../engine/geo';
import { LAKES } from '../data/lakes';
const pl = (id: string) => PLACES.find(p => p.id === id)!;
import { localFrame } from '../engine/geo';
export const markAt = (p: LL, style: MarkerStyle = 'dot', label = ''): Marker => ({ lat: p.lat, lon: p.lon, style, label });
/** view centred on a place's spot */
export function spotView(placeId: string, span: number, dx = 0, dy = 0) { const p = pl(placeId), [x, y] = localFrame(p).fwd(p.spot); return { cx: x + dx, cy: y + dy, span }; }
export const DEFAULT_STOPS: City[] = [
  { name: 'Lisbon', country: 'Portugal', lat: 38.723, lon: -9.145 }, { name: 'Marrakesh', country: 'Morocco', lat: 31.63, lon: -8 }, { name: 'Athens', country: 'Greece', lat: 37.983, lon: 23.733 },
  { name: 'Istanbul', country: 'Turkey', lat: 41.105, lon: 29.01 }, { name: 'Tbilisi', country: 'Georgia', lat: 41.725, lon: 44.791 },
];
export const TERRAIN_VIEW: Record<string, { cx: number; cy: number; span: number }> = { rainier: { cx: 300, cy: -1550, span: 12200 }, 'grand-canyon': { cx: 0, cy: 300, span: 12600 }, 'crater-lake': { cx: 0, cy: 0, span: 13800 } };
export const BASE: Design = {
  comp: 'blockwork', palette: 'lido', type: 'poster', size: '18x24', shape: 'portrait', frame: 'none', variant: '', hide: {}, title: 'Barcelona', subtitle: 'Catalonia', date: '', inscription: '',
  placeId: 'barcelona', view: spotView('barcelona', 5200), spot: pl('barcelona').spot, markers: [markAt(pl('barcelona').spot)], crop: 'bleed', colourBy: 'bearing', heading: 0, colourShift: 0,
  terrainId: 'grand-canyon', tview: TERRAIN_VIEW['grand-canyon'], lakeId: LAKES[0].id, lview: { cx: 0, cy: 0, span: 0 }, unit: 'km', showRoute: true,
  trio: [{ placeId: 'paris', label: 'Paris' }, { placeId: 'new-york', label: 'New York' }, { placeId: 'savannah', label: 'Savannah' }], stops: DEFAULT_STOPS,
};
const DOOR = { lat: 32.071, lon: -81.0953 };
/** Sample design for each composition: what the landing wall and the contact sheet show first. */
export const SHOW: Record<CompId, Partial<Design> & { sample?: 'marathon' | 'canyon' | 'ridge' }> = {
  ripple: { palette: 'slate', type: 'letter', lakeId: 'winnipesaukee', spot: LAKES[0].spot, markers: [markAt(LAKES[0].spot, 'house')], title: 'Everyone knows the way', subtitle: 'Lake Winnipesaukee, New Hampshire', inscription: 'The Alder family, since 1987', unit: 'mi' },
  doorstep: { palette: 'oat', type: 'atelier', placeId: 'savannah', spot: DOOR, markers: [markAt(DOOR, 'house')], view: spotView('savannah', 1500), title: 'The front door is here', subtitle: 'Forsyth Park, Savannah', date: '2026-03-14' },
  homeward: { palette: 'gilt', type: 'letter', placeId: 'san-francisco', spot: pl('san-francisco').spot, markers: [markAt(pl('san-francisco').spot)], view: spotView('san-francisco', 4200), title: 'It started on this corner', subtitle: 'San Francisco', date: '2021-02-13' },
  throughline: { palette: 'heather', type: 'gazette', view: { cx: 0, cy: 0, span: 2400 }, title: 'Three addresses in, still counting', subtitle: '', trio: [{ placeId: 'san-francisco', label: 'Met, San Francisco', date: '2019-06-08' }, { placeId: 'paris', label: 'Engaged, Paris', date: '2023-04-21' }, { placeId: 'barcelona', label: 'Married, Barcelona', date: '2025-09-13' }] },
  lamplight: { palette: 'lamplight', type: 'signal', placeId: 'new-york', spot: pl('new-york').spot, markers: [markAt(pl('new-york').spot)], view: spotView('new-york', 1300), title: 'You said one drink', subtitle: 'New York', date: '2022-11-04' },
  surveyor: { palette: 'sepia', type: 'almanac', placeId: 'amsterdam', spot: pl('amsterdam').spot, markers: [], view: spotView('amsterdam', 3600), title: 'Amsterdam', subtitle: 'The canal ring and the harbour', date: '2025-05-10' },
  tideline: { palette: 'tideline', type: 'cabin', placeId: 'san-francisco', spot: pl('san-francisco').spot, markers: [markAt(pl('san-francisco').spot)], view: { cx: 0, cy: 0, span: 9000 }, title: 'Same week, every summer', subtitle: 'San Francisco' },
  ferry: { palette: 'apricot', type: 'marquee', terrainId: 'crater-lake', tview: { cx: 0, cy: 0, span: 13800 }, markers: [], spot: { lat: 42.94, lon: -122.11 }, title: 'The slow boat to dinner', subtitle: 'Crater Lake, Oregon' },
  outlook: { palette: 'fjord', type: 'marquee', shape: 'landscape', terrainId: 'smokies', spot: { lat: 35.5628, lon: -83.4985 }, heading: 200, tview: { cx: 0, cy: 0, span: 42000 }, markers: [], title: 'Ridge after ridge after ridge', subtitle: 'Great Smoky Mountains', unit: 'mi' },
  relief: { palette: 'fjord', type: 'cabin', terrainId: 'crater-lake', tview: { cx: 0, cy: 0, span: 13800 }, spot: { lat: 42.94, lon: -122.11 }, markers: [], title: 'Up to the rim', subtitle: 'Crater Lake, Oregon', unit: 'mi' },
  fineline: { palette: 'proof', type: 'gazette', placeId: 'savannah', spot: pl('savannah').spot, markers: [], view: spotView('savannah', 5400, 300, 300), title: 'Every corner of it', subtitle: 'Savannah, Georgia' },
  blockwork: { palette: 'lido', type: 'poster', placeId: 'barcelona', spot: pl('barcelona').spot, markers: [markAt(pl('barcelona').spot)], view: spotView('barcelona', 5000, -300, -300), title: 'Barcelona', subtitle: 'Carrer de Mallorca, the second flat', date: '2019-06-14' },
  nightflight: { palette: 'loganberry', type: 'signal', placeId: 'paris', spot: pl('paris').spot, markers: [markAt(pl('paris').spot)], view: spotView('paris', 5200), heading: 62, title: 'We missed the last train home', subtitle: 'Pont Saint-Michel', date: '2022-10-08' },
  lettered: { palette: 'allotment', type: 'poster', placeId: 'savannah', spot: pl('savannah').spot, markers: [], view: spotView('savannah', 5000, 400, 300), title: 'Savannah', subtitle: 'Home since 1998' },
  overlap: { palette: 'larch', type: 'depot', view: { cx: 0, cy: 0, span: 4300 }, title: 'Imogen and Teo', subtitle: '', date: '2024-05-18', trio: [{ placeId: 'amsterdam', label: 'Imogen, Amsterdam' }, { placeId: 'san-francisco', label: 'Teo, San Francisco' }, { placeId: 'barcelona', label: 'Married in Barcelona' }] },
  curtain: { palette: 'lido', type: 'poster', title: 'Forty-two point two', subtitle: 'San Francisco, the long way round', date: '2026-10-04', heading: 24, sample: 'marathon' },
  kilometres: { palette: 'saltmarsh', type: 'depot', title: 'All forty-two', subtitle: 'San Francisco', date: '2026-10-04', sample: 'marathon' },
  strata: { palette: 'larch', type: 'poster', terrainId: 'grand-canyon', tview: TERRAIN_VIEW['grand-canyon'], title: 'Down, then up', subtitle: 'Grand Canyon', date: '2026-04-18', sample: 'canyon' },
  hachure: { palette: 'proof', type: 'survey', terrainId: 'rainier', tview: TERRAIN_VIEW.rainier, title: 'Mount Rainier', subtitle: 'Ridge day', date: '2026-08-08', sample: 'ridge' },
  oneline: { palette: 'lido', type: 'fairground', title: 'The long way east', subtitle: 'Four borders, one rucksack', date: '2025-09-02', stops: DEFAULT_STOPS },
};
export function showDesign(id: CompId, over: Partial<Design> = {}): { design: Design; sample?: 'marathon' | 'canyon' | 'ridge' } { const { sample, ...rest } = SHOW[id]; return { design: { ...BASE, ...rest, comp: id, ...over }, sample }; }
