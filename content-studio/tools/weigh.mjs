/** How heavy is a scene? Prints triangles for one pass at each storyboard time. Run: node tools/weigh.mjs <episode> [t1,t2] */
import path from 'node:path'; import { open, root } from './browser.mjs';
const id = process.argv[2], e = (await import(path.join(root, `episodes/${id}/episode.ts`))).episode, ts = process.argv[3] ? process.argv[3].split(',').map(Number) : e.stills;
const { b, p } = await open(id, '&samples=1'); for (const t of ts) { const [n, ms] = await p.evaluate(t => { const a = performance.now(), n = window.__studio.tris(t); return [n, performance.now() - a]; }, t); console.log(`${id} ${t}s  ${(n / 1e6).toFixed(2)} million triangles  ${Math.round(ms)} ms`); } await b.close();
