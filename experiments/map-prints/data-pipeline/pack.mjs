// Packs world outlines and the sample GPX files into deflated blobs for the build.
// usage: node data-pipeline/pack.mjs   (towns: build_gazetteer.mjs)
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'; import { deflateRawSync } from 'node:zlib'; import { createRequire } from 'node:module';
const req = createRequire(import.meta.url); const out = new URL('../src/data/', import.meta.url).pathname;
const pack = (name, buf) => { const z = deflateRawSync(buf, { level: 9 }); writeFileSync(out + name, z); console.log(name, buf.length, '->', z.length); };
const topo = JSON.parse(readFileSync(req.resolve('world-atlas/countries-50m.json')));
for (const g of topo.objects.countries.geometries) delete g.properties;
pack('world.bin', Buffer.from(JSON.stringify(topo)));
const dir = new URL('../samples/', import.meta.url).pathname;
for (const s of readdirSync(dir)) if (s.endsWith('.gpx')) pack('samples/' + s.replace('.gpx', '.bin'), readFileSync(dir + s));
