// Packs a town list for the page from GeoNames (through the all-the-cities package): US towns over 2,000 people, everywhere else over 20,000.
// usage: node data-pipeline/build_gazetteer.mjs
import { writeFileSync } from 'node:fs'; import { deflateRawSync } from 'node:zlib'; import { createRequire } from 'node:module';
import { region } from './regions.mjs';
const all = createRequire(import.meta.url)('all-the-cities'), pick = all.filter(c => !/^PPL[XHQW]$/.test(c.featureCode) && c.population >= (c.country === 'US' ? 2000 : 20000)).sort((a, b) => b.population - a.population);
const txt = pick.map(c => [c.name.replace(/\s+/g, ' '), region(c), c.country, c.loc.coordinates[1].toFixed(3), c.loc.coordinates[0].toFixed(3)].join('\t')).join('\n'), z = deflateRawSync(txt, { level: 9 });
writeFileSync(new URL('../src/data/cities.bin', import.meta.url), z); console.log(pick.length, 'towns', txt.length, '->', z.length, 'bytes');
