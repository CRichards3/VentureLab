// Packs world outlines, a city gazetteer and the sample GPX files into deflated blobs for the build.
// usage: node data-pipeline/pack.mjs path/to/ne_10m_populated_places_simple.geojson
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'; import { deflateRawSync } from 'node:zlib'; import { createRequire } from 'node:module';
const req = createRequire(import.meta.url); const out = new URL('../src/data/', import.meta.url).pathname;
const pack = (name, buf) => { const z = deflateRawSync(buf, { level: 9 }); writeFileSync(out + name, z); console.log(name, buf.length, '->', z.length); };
const topo = JSON.parse(readFileSync(req.resolve('world-atlas/countries-50m.json')));
for (const g of topo.objects.countries.geometries) delete g.properties;
pack('world.bin', Buffer.from(JSON.stringify(topo)));
if (process.argv[2]) {
  const f = JSON.parse(readFileSync(process.argv[2])).features.map(x => x.properties)
    .filter(p => p.scalerank <= 7 || p.pop_max > 250000 || p.adm0cap)
    .sort((a, b) => b.pop_max - a.pop_max).map(p => [p.name, p.adm0name === 'United States of America' ? p.adm1name || 'United States' : p.adm0name, +p.latitude.toFixed(3), +p.longitude.toFixed(3)]);
  console.log(f.length, 'cities'); pack('cities.bin', Buffer.from(JSON.stringify(f)));
}
const dir = new URL('../samples/', import.meta.url).pathname;
for (const s of readdirSync(dir)) if (s.endsWith('.gpx')) pack('samples/' + s.replace('.gpx', '.bin'), readFileSync(dir + s));
