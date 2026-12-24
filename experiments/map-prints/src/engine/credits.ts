/** Exact credit wording. Every composition declares its sources and must print the matching lines. */
export type Source = 'osm' | 'terrain' | 'world' | 'gpx' | 'sample';
export const CREDIT: Record<Source, string> = {
  osm: '© OpenStreetMap contributors, Overture Maps Foundation. Data: ODbL, openstreetmap.org/copyright',
  terrain: 'Terrain: USGS 3DEP via AWS Terrain Tiles',
  world: 'Outlines: Natural Earth',
  gpx: 'Route from your own GPX recording',
  sample: 'Sample route: invented, not a real recording or course',
};
export const creditLines = (s: Source[]) => [...new Set(s)].map(k => CREDIT[k]);
