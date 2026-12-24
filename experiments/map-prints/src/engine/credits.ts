/** Exact credit wording. Every composition declares its sources and must print the matching lines. */
export type Source = 'osm' | 'world' | 'gpx' | 'sample';
export const CREDIT: Record<Source, string> = {
  osm: '© OpenStreetMap contributors, Overture Maps Foundation. Data: ODbL, openstreetmap.org/copyright',
  world: 'Outlines: Natural Earth',
  gpx: 'Route from your own GPX recording',
  sample: 'Sample route: invented, not a real recording or course',
};
/** AWS Terrain Tiles are a mix. Each tile names its sources in a header, and each source asks for its own wording. */
const TERRAIN: [RegExp, string][] = [
  [/^ned/, '3DEP data courtesy of the U.S. Geological Survey'],
  [/^(srtm|gmted)/, 'SRTM and GMTED2010 data courtesy of the U.S. Geological Survey'],
  [/^eudem/, 'Produced using Copernicus data and information funded by the European Union - EU-DEM layers'],
  [/^uk_lidar/, '© Environment Agency copyright and/or database right 2015. All rights reserved'],
  [/^nzlinz/, 'Copyright 2011 Crown copyright (c) Land Information New Zealand and the New Zealand Government'],
  [/^nrcan/, 'Contains information licensed under the Open Government Licence – Canada'],
  [/^mx_lidar/, 'Source: INEGI, Continental relief, 2016'],
  [/^kartverket/, '© Kartverket'],
  [/^austria/, '© offene Daten Österreichs – Digitales Geländemodell (DGM) Österreich'],
  [/^geoscience_au/, '© Commonwealth of Australia (Geoscience Australia) 2017'],
  [/^(pgdc|arcticdem)/, 'DEM(s) were created from DigitalGlobe, Inc., imagery and funded under National Science Foundation awards 1043681, 1559691, and 1542736'],
  [/^etopo/, 'ETOPO1: U.S. National Oceanic and Atmospheric Administration'],
];
/** One line for the ground, naming every source the tiles used. An unknown source is printed by its own name rather than hidden. */
export function terrainCredit(sources: string[] | undefined): string {
  const s = sources?.length ? sources.filter(x => !/^(openstreetmap|tomtom|esri|microsoft|google)/i.test(x)) : []; const found = TERRAIN.filter(([re]) => s.some(x => re.test(x.toLowerCase()))).map(t => t[1]), odd = s.filter(x => !TERRAIN.some(([re]) => re.test(x.toLowerCase())));
  return `Terrain: ${[...found, ...odd].join('; ') || '3DEP data courtesy of the U.S. Geological Survey'}. Via AWS Terrain Tiles`;
}
export type Credit = Source | (string & {});
export const creditLines = (s: Credit[]) => [...new Set(s)].map(k => CREDIT[k as Source] ?? k);
