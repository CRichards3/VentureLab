// node pictures.mjs   Remakes the pictures that are not taken from finished films:
//   www/media/dir/*.webp  the lamp in all eight directions
//   www/media/og.jpg      the picture shown when someone shares the link (uses the posters, so run build.mjs --masters first)
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { dataUrl, fromData, openPage, readProject, serve } from '../studio/scripts/lib.mjs';
const here = import.meta.dirname, media = join(here, 'www/media'), dir = join(media, 'dir'); mkdirSync(dir, { recursive: true });
const DIRS = ['atelier', 'kinetic', 'datum', 'salon', 'parade', 'circuit', 'hearth', 'bulletin'];
const webp = (jpg, to, q) => { const t = to + '.tmp.jpg'; writeFileSync(t, jpg); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', t, '-quality', String(q), to]); rmSync(t); };
const s = await serve(), { b, page } = await openPage(s.url);
try {
  for (const d of DIRS) {
    const p = readProject(join(here, '../portfolio/brasslamp/project.json')); p.look = { ...p.look, direction: d, format: '4:5', ...(d === 'salon' ? {} : { palette: undefined }) };
    await page.evaluate((q) => window.specreel.load(q, { recompose: true }), p); webp(fromData(await page.evaluate(() => window.specreel.still(2, 864, 'image/jpeg', 0.95))), join(dir, d + '.webp'), 86); console.log(d);
  }
  const font = `data:font/woff2;base64,${readFileSync(join(here, 'www/fonts/archivo.woff2')).toString('base64')}`, logo = readFileSync(join(here, '../brand/logo.svg'), 'utf8');
  const og = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await og.setContent(`<style>@font-face{font-family:A;src:url(${font});font-weight:100 900;font-stretch:62% 125%}*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;overflow:hidden;background:#E6E8EA;color:#17181B;font-family:A;display:flex;gap:44px;padding:56px 0 0 60px}div.t{width:500px;display:flex;flex-direction:column;gap:30px}.logo svg{width:236px;height:auto;display:block}h1{font-size:70px;line-height:.98;font-weight:780;letter-spacing:-.025em}p{font-size:27px;line-height:1.35;color:#50545B}.f{display:flex;gap:16px}.f img{height:640px;width:auto;display:block}</style><div class="t"><div class="logo">${logo}</div><h1>Your product photos, made into ads</h1><p>A finished 15-second ad from the photos you already have.</p></div><div class="f">${['shoe', 'brasslamp'].map((n) => `<img src="${dataUrl(join(media, n + '-9x16.webp'))}">`).join('')}</div>`);
  await og.evaluate(async () => { await document.fonts.load('700 40px A'); await Promise.all([...document.images].map((i) => i.decode())); }); await og.screenshot({ path: join(media, 'og.jpg'), type: 'jpeg', quality: 88 }); console.log('og.jpg');
} finally { await b.close(); s.stop(); }
