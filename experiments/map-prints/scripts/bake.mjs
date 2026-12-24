// Fetches the small sets of map data built into the page, so the samples work offline. Needs the internet unless .cache already holds them.
// usage: node scripts/bake.mjs   (after npm run build)
import { readFileSync, writeFileSync } from 'node:fs'; import { join } from 'node:path'; import { E, ROOT } from './engine.mjs';
const s = E.openService(join(ROOT, '.cache')), D = join(ROOT, 'src/data'), put = (f, b) => { writeFileSync(join(D, f), b); console.log(f, Math.round(b.length / 1000), 'KB'); };
put('lakes/winnipesaukee.bin', await s.fetch({ kind: 'lake', lat: 43.6, lon: -71.34, radius: 2000 })); put('lakes/squam.bin', await s.fetch({ kind: 'lake', lat: 43.7446, lon: -71.5507, radius: 2000 }));
for (const [lat, lon, radius] of [[32.071, -81.0953, 1900], [40.7308, -73.9973, 1900]]) put(`buildings/${lat}_${lon}_${radius}.bin`, await s.fetch({ kind: 'buildings', lat, lon, radius }));
const file = join(D, 'terrain/index.json'), idx = JSON.parse(readFileSync(file, 'utf8'));
for (const [id, name, region, at, r] of [['squam-lake', 'Squam Lake', 'New Hampshire', [43.745, -71.548], 6500], ['smokies', 'Great Smoky Mountains', 'Tennessee and North Carolina', [35.5628, -83.4985], 35000]]) {
  const b = await s.fetch({ kind: 'terrain', lat: at[0], lon: at[1], radius: r }), n = new DataView(b.buffer, b.byteOffset).getUint32(4), h = JSON.parse(Buffer.from(b.subarray(8, 8 + n)).toString()); put(`terrain/${id}.bin`, b);
  const { lat, lon, hx, hy, nx, ny, cell, base, min, max, sources, release } = h; idx.terrains[id] = { id, name, region, lat, lon, hx, hy, nx, ny, cell, base, min, max, packed: true, sources, release };
}
writeFileSync(file, JSON.stringify(idx, null, 1) + '\n'); process.exit(0);
