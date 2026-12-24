// npm run cut -- in.jpg out.webp [in2 out2 ...]   the studio's own cutout, from the command line. Prefix an input with "=" to only resize it.
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { dataUrl, fromData, openPage, serve } from './lib.mjs';
const a = process.argv.slice(2), s = await serve(), { b, page } = await openPage(s.url);
try { for (let i = 0; i + 1 < a.length; i += 2) { const keep = a[i].startsWith('='), f = a[i].replace(/^=/, ''), out = a[i + 1]; if (existsSync(out)) continue; const t = Date.now(); mkdirSync(dirname(out), { recursive: true }); if (keep) { writeFileSync(out, fromData(await page.evaluate((u) => window.specreel.shrinkTo(u, 1700, 0.86), dataUrl(f)))); continue; } const r = await page.evaluate((u) => window.specreel.cutout(u), dataUrl(f)); writeFileSync(out, fromData(r.src)); console.log(out.split('/').slice(-3).join('/'), r.method, `${r.w}x${r.h}`, `${((Date.now() - t) / 1000).toFixed(1)} s`, r.warnings.join(' ')); } } finally { await b.close(); s.stop(); }
