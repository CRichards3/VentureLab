import { PLACES } from '../data/places';
import type { City } from '../data/world';
import type { CompId, Design } from './design';
const pl = (id: string) => PLACES.find(p => p.id === id)!;
import { localFrame } from '../engine/geo';
/** view centred on a place's spot */
export function spotView(placeId: string, span: number, dx = 0, dy = 0) { const p = pl(placeId), [x, y] = localFrame(p).fwd(p.spot); return { cx: x + dx, cy: y + dy, span }; }
export const DEFAULT_STOPS: City[] = [
  { name: 'Lisbon', country: 'Portugal', lat: 38.723, lon: -9.145 }, { name: 'Marrakesh', country: 'Morocco', lat: 31.63, lon: -8 }, { name: 'Athens', country: 'Greece', lat: 37.983, lon: 23.733 },
  { name: 'Istanbul', country: 'Turkey', lat: 41.105, lon: 29.01 }, { name: 'Tbilisi', country: 'Georgia', lat: 41.725, lon: 44.791 },
];
export const TERRAIN_VIEW: Record<string, { cx: number; cy: number; span: number }> = { rainier: { cx: 300, cy: -1550, span: 12200 }, 'grand-canyon': { cx: 0, cy: 300, span: 12600 }, 'crater-lake': { cx: 0, cy: 0, span: 13800 } };
export const BASE: Design = {
  comp: 'blockwork', palette: 'lido', type: 'poster', size: '12x16', title: 'Barcelona', subtitle: 'Catalonia', date: '', inscription: '',
  placeId: 'barcelona', view: spotView('barcelona', 5200), spot: pl('barcelona').spot, marker: true, crop: 'bleed', colourBy: 'bearing', heading: 0, colourShift: 0,
  terrainId: 'grand-canyon', tview: TERRAIN_VIEW['grand-canyon'], unit: 'km', showRoute: true,
  trio: [{ placeId: 'paris', label: 'Paris' }, { placeId: 'new-york', label: 'New York' }, { placeId: 'savannah', label: 'Savannah' }], stops: DEFAULT_STOPS,
};
/** Sample design for each composition: what the landing wall and the contact sheet show first. */
export const SHOW: Record<CompId, Partial<Design> & { sample?: 'marathon' | 'canyon' | 'ridge' }> = {
  blockwork: { palette: 'lido', type: 'poster', placeId: 'barcelona', spot: pl('barcelona').spot, view: spotView('barcelona', 5000, -300, -300), title: 'Barcelona', subtitle: 'Carrer de Mallorca, the second flat', date: '2019-06-14' },
  nightflight: { palette: 'loganberry', type: 'signal', placeId: 'paris', spot: pl('paris').spot, view: spotView('paris', 5200), heading: 62, title: 'We missed the last train home', subtitle: 'Pont Saint-Michel', date: '2022-10-08' },
  lettered: { palette: 'allotment', type: 'poster', placeId: 'savannah', spot: pl('savannah').spot, view: spotView('savannah', 5000, 400, 300), title: 'Savannah', subtitle: 'Home since 1998', marker: false },
  overlap: { palette: 'larch', type: 'depot', view: { cx: 0, cy: 0, span: 4300 }, title: 'Imogen and Teo', subtitle: '', date: '2024-05-18', trio: [{ placeId: 'amsterdam', label: 'Imogen, Amsterdam' }, { placeId: 'san-francisco', label: 'Teo, San Francisco' }, { placeId: 'barcelona', label: 'Married in Barcelona' }] },
  curtain: { palette: 'lido', type: 'poster', title: 'Forty-two point two', subtitle: 'San Francisco, the long way round', date: '2026-10-04', heading: 24, sample: 'marathon' },
  kilometres: { palette: 'saltmarsh', type: 'depot', title: 'All forty-two', subtitle: 'San Francisco', date: '2026-10-04', sample: 'marathon' },
  strata: { palette: 'larch', type: 'poster', terrainId: 'grand-canyon', tview: TERRAIN_VIEW['grand-canyon'], title: 'Down, then up', subtitle: 'Grand Canyon', date: '2026-04-18', sample: 'canyon' },
  hachure: { palette: 'proof', type: 'survey', terrainId: 'rainier', tview: TERRAIN_VIEW.rainier, title: 'Mount Rainier', subtitle: 'Ridge day', date: '2026-08-08', sample: 'ridge' },
  oneline: { palette: 'lido', type: 'fairground', title: 'The long way east', subtitle: 'Four borders, one rucksack', date: '2025-09-02', stops: DEFAULT_STOPS },
};
export function showDesign(id: CompId, over: Partial<Design> = {}): { design: Design; sample?: 'marathon' | 'canyon' | 'ridge' } { const { sample, ...rest } = SHOW[id]; return { design: { ...BASE, ...rest, comp: id, ...over }, sample }; }
