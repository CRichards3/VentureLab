// node scripts/sheet.mjs fixture.json out.png [--every 0.5] [--from 0] [--to 99] [--cols 8] [--w 240]
// Contact sheet straight from the renderer (no video step), for fast looking.
import { writeFileSync } from 'node:fs';
import { openEngine, readProject } from './lib.mjs';
const [file, out, ...rest] = process.argv.slice(2); const o = (k, d) => { const i = rest.indexOf('--' + k); return i < 0 ? d : Number(rest[i + 1]); }; const { browser, page } = await openEngine();
try {
  const info = await page.evaluate((p) => window.specreel.load(p), readProject(file)); const times = []; for (let t = o('from', 0); t < Math.min(o('to', 999), info.duration); t += o('every', 0.5)) times.push(t);
  const url = await page.evaluate(async ({ times, cols, w }) => { const h = Math.round((w * 16) / 9), c = document.createElement('canvas'); c.width = cols * (w + 8); c.height = Math.ceil(times.length / cols) * (h + 8); const x = c.getContext('2d'); x.fillStyle = '#777'; x.fillRect(0, 0, c.width, c.height); for (let i = 0; i < times.length; i++) { const im = new Image(); im.src = window.specreel.frame(times[i], { width: w, type: 'image/png' }); await im.decode(); const X = (i % cols) * (w + 8) + 4, Y = Math.floor(i / cols) * (h + 8) + 4; x.drawImage(im, X, Y); x.fillStyle = '#000'; x.fillRect(X, Y + h - 16, 40, 16); x.fillStyle = '#fff'; x.font = '12px sans-serif'; x.fillText(times[i].toFixed(2), X + 5, Y + h - 4); } return c.toDataURL('image/png'); }, { times, cols: o('cols', 8), w: o('w', 240) });
  writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); console.log(out, JSON.stringify(info)); const cs = await page.evaluate(() => window.specreel.claimSheet()); for (const l of cs.split('\r\n')) if (/"(blocked|unlinked)"/.test(l)) console.log(l);
} finally { await browser.close(); }
