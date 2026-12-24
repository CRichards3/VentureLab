// PORT=4720 node scripts/eight.mjs project.json folder : the opening of one product in all eight directions, 4:5, for the website.
import { mkdirSync, writeFileSync } from 'node:fs'; import { join } from 'node:path'; import { fromData, openPage, readProject, serve } from './lib.mjs'; import { ORDER } from '../src/engine/directions/meta.ts';
const p = readProject(process.argv[2]), out = process.argv[3]; mkdirSync(out, { recursive: true }); const s = await serve(), { b, page } = await openPage(s.url);
for (const d of ORDER) { const q = structuredClone(p); q.look = { ...q.look, direction: d, format: '4:5', primary: undefined, accent: undefined }; const i = await page.evaluate((q) => window.specreel.load(q, { recompose: true }), q), h = i.spans[0]; writeFileSync(join(out, d + '.webp'), fromData(await page.evaluate((t) => window.specreel.still(t, 864, 'image/webp', 0.86), h.start + h.dur * 0.72))); }
await b.close(); s.stop(); console.log('8 pictures in ' + out);
