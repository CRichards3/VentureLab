// npm run sheet -- project.json out.jpg [--n 24] [--w 200] [--cols 8] [--format 1:1] [--direction salon] [--seed 2] [--duration 10] [--from 0 --to 5]
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { openPage, readProject, serve } from './lib.mjs';
const [file, out, ...rest] = process.argv.slice(2), o = (k, d) => { const i = rest.indexOf('--' + k); return i < 0 ? d : rest[i + 1]; };
if (!file || !out) { console.error('Usage: npm run sheet -- project.json out.jpg'); process.exit(2); }
const p = readProject(file); let re = false; for (const k of ['format', 'direction']) if (o(k)) { p.look[k] = o(k); re = true; } for (const k of ['seed', 'duration']) if (o(k)) { p.look[k] = +o(k); re = true; } if (o('format') && !o('direction') && !o('seed') && !o('duration')) re = false;
const s = await serve(), { b, page } = await openPage(s.url);
try {
  const t0 = Date.now(), info = await page.evaluate(([p, re]) => window.specreel.load(p, { recompose: re }), [p, re]), n = +o('n', 24), w = +o('w', 200), cols = +o('cols', p.look.format === '16:9' ? 5 : 8), from = +o('from', 0), to = +o('to', info.dur), h = Math.round((w * info.H) / info.W), fr = [];
  for (let i = 0; i < n; i++) fr.push(await page.evaluate(([t, w]) => window.specreel.still(t, w), [from + ((i + 0.5) / n) * (to - from), w]));
  const png = await page.evaluate(async ([fr, w, h, cols]) => { const c = document.createElement('canvas'); c.width = cols * (w + 6); c.height = Math.ceil(fr.length / cols) * (h + 6); const x = c.getContext('2d'); x.fillStyle = '#888'; x.fillRect(0, 0, c.width, c.height); for (let i = 0; i < fr.length; i++) { const im = new Image(); im.src = fr[i]; await im.decode(); x.drawImage(im, (i % cols) * (w + 6) + 3, Math.floor(i / cols) * (h + 6) + 3); } return c.toDataURL('image/jpeg', 0.9); }, [fr, w, h, cols]);
  mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, Buffer.from(png.split(',')[1], 'base64')); console.log(out, `${info.dur.toFixed(2)} s`, info.spans.map((s) => `${s.type} ${s.dur.toFixed(1)}`).join(' | '), `${((Date.now() - t0) / n).toFixed(0)} ms/still`);
} finally { await b.close(); s.stop(); }
