import { useState } from 'react';
import { zipSync, strToU8 } from 'fflate';
import { LAKES, loadLake } from '../data/lakes';
import { loadPlace, OVERTURE_RELEASE, PLACES } from '../data/places';
import { loadTerrain, TERRAINS } from '../data/terrain';
import type { Feature } from '../data/bin';
import { localFrame, type LL } from '../engine/geo';
import { Dialog } from './Dialog';
import { mb, saveBlob } from './ExportPanel';
const FONTS = 'League Gothic, Barlow Condensed, Old Standard TT, Syne, Martian Mono, Archivo Black, Familjen Grotesk, Bevan, Jost, Cormorant Garamond, Pinyon Script, Bodoni Moda, IM Fell English, Instrument Serif, Instrument Sans, Big Shoulders Display';
const CLASS = ['motorway', 'main', 'secondary', 'minor', 'service', 'path'];
/** The ODbL asks anyone who passes on this data to offer it openly. This writes what is built into the page as ordinary GeoJSON. */
export function openData(): Uint8Array {
  const files: Record<string, Uint8Array> = {}, geo = (at: LL, sets: [string, Feature[], boolean][]) => { const f = localFrame(at), pt = (r: ArrayLike<number>, shut: boolean) => { const o: [number, number][] = []; for (let i = 0; i < r.length; i += 2) { const p = f.inv(r[i], r[i + 1]); o.push([+p.lon.toFixed(6), +p.lat.toFixed(6)]); } if (shut && o.length) o.push(o[0]); return o; }; return strToU8(JSON.stringify({ type: 'FeatureCollection', features: sets.flatMap(([kind, fs, area]) => fs.map(x => ({ type: 'Feature', properties: { kind }, geometry: area ? { type: 'Polygon', coordinates: x.map(r => pt(r, true)) } : { type: 'LineString', coordinates: pt(x[0], false) } }))) })); };
  for (const m of PLACES) { const p = loadPlace(m.id); files[`places/${m.id}.geojson`] = geo(p, [...p.streets.map((s, i): [string, Feature[], boolean] => [`street: ${CLASS[i]}`, s, false]), ...p.ring_.map((s, i): [string, Feature[], boolean] => [`street beyond: ${CLASS[i]}`, s, false]), ['water', p.water, true], ['water beyond', p.waterRing, true], ['park', p.parks, true], ['block', p.blocks, true]]); }
  for (const m of LAKES) { const l = loadLake(m.id); files[`lakes/${m.id}.geojson`] = geo(l, [['lake', [l.shape], true], ['other water', l.others, true]]); } for (const m of TERRAINS) { const t = loadTerrain(m.id); files[`water-on-terrain/${m.id}.geojson`] = geo(t, [['water', t.water, true], ['stream', t.streams, false]]); }
  files['README.txt'] = strToU8(`Map data built into Hachure, simplified from Overture Maps release ${OVERTURE_RELEASE}.\n© OpenStreetMap contributors, Overture Maps Foundation. openstreetmap.org/copyright\nThis database is made available under the Open Database License 1.0: https://opendatacommons.org/licenses/odbl/1-0/\nIndividual contents are under the Database Contents License: https://opendatacommons.org/licenses/dbcl/1-0/\n"block" shapes are the ground between streets, worked out by Hachure. Building outlines are left out of this file to keep it small; the same script can write them.\n`); return zipSync(files, { level: 6 });
}
export function Licences({ close }: { close: () => void }) {
  const [st, setSt] = useState(''); return <Dialog title="Fonts, map data and licences" close={close}>
    <h3>Map data</h3><ul className="lic"><li><b>Streets, water, parks and buildings.</b> © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, Overture Maps Foundation. Open Database License 1.0. A print may be sold if it carries the credit line, which every print here does. The data itself stays open: anyone may have it on the same terms.</li><li><b>Ground.</b> AWS Terrain Tiles. The credit on each print names the survey the heights came from. In the US that is the U.S. Geological Survey’s 3DEP.</li><li><b>Town names.</b> <a href="https://www.geonames.org/">GeoNames</a>, Creative Commons Attribution 4.0, shortened to larger towns.</li><li><b>Country outlines.</b> Natural Earth, public domain.</li></ul>
    <button className="btn quiet" onClick={() => { setSt('Packing'); setTimeout(() => { try { const z = openData(); saveBlob(new Blob([z as BlobPart], { type: 'application/zip' }), 'hachure-open-map-data.zip'); setSt(`Saved hachure-open-map-data.zip, ${mb(z.length)}.`); } catch (e) { setSt((e as Error).message); } }, 30); }}>Download the built-in map data</button><p className="fine" role="status">{st || 'GeoJSON files, under the Open Database License.'}</p>
    <h3>Typefaces</h3><p>{FONTS}. All under the SIL Open Font License 1.1, through Fontsource. Prints carry outlines, not font files.</p>
    <h3>Code in this page</h3><p>React, fflate and opentype.js (MIT). d3-geo, d3-contour, topojson-client and world-atlas (ISC). The local server also uses pmtiles, pbf and @mapbox/vector-tile (BSD 3-Clause), clipper2-ts (Boost 1.0) and @napi-rs/canvas (MIT).</p>
    <h3>Not covered</h3><p>Race names, team names, park emblems and logos belong to their owners. Do not add them to a print without permission.</p></Dialog>;
}
