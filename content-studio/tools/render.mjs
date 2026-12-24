// node tools/render.mjs <film> [--out f.mp4] [--from s] [--to s] [--fps n] [--crf n] [--narration voice.wav] [--workers n] [--stills 1,2.5,4]
import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT ?? (() => { try { require.resolve('playwright'); return 'playwright'; } catch { return execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright'; } })());
const a = process.argv.slice(2), film = a[0] ?? 'scale-theory';
const opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
const root = path.resolve(import.meta.dirname, '..');
const page0 = pathToFileURL(path.resolve(opt('dist', path.join(root, 'dist')), 'index.html')).href + `?capture&film=${film}`;
const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const open = async () => {
  const b = await chromium.launch({ args }); const p = await b.newPage();
  p.on('pageerror', e => console.error('page:', e.message));
  await p.goto(page0); await p.waitForFunction(() => window.__film || window.__error, null, { timeout: 120000 });
  const err = await p.evaluate(() => window.__error); if (err) { console.error(err); process.exit(1); }
  return { b, p, meta: await p.evaluate(() => window.__film) };
};
fs.mkdirSync(path.join(root, 'renders'), { recursive: true });
if (opt('stills')) {
  const { b, p } = await open(); const dir = opt('dir', path.join(root, 'renders/stills')); fs.mkdirSync(dir, { recursive: true });
  for (const t of opt('stills').split(',')) { const s = Date.now(); fs.writeFileSync(path.join(dir, `${film}-${t.padStart(5, '0')}.jpg`), Buffer.from(await p.evaluate(t => window.__frame(t, .9), +t), 'base64')); console.log(t, Date.now() - s + 'ms'); }
  await b.close(); process.exit(0);
}
const n = +opt('workers', 2), ws = await Promise.all(Array.from({ length: n }, open)), meta = ws[0].meta;
const fps = +opt('fps', meta.fps), from = +opt('from', 0), to = +opt('to', meta.duration), total = Math.round((to - from) * fps);
const out = path.resolve(opt('out', path.join(root, `renders/${film}.mp4`))), voice = opt('narration');
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', fps, '-c:v', 'mjpeg', '-i', '-', ...(voice ? ['-i', voice] : []),
  '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', opt('crf', '19'),
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', ...(voice ? ['-c:a', 'aac', '-b:a', '192k'] : []), '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
const done = new Map(); let next = 0, write = 0; const t0 = Date.now();
await Promise.all(ws.map(async w => {
  while (next < total) {
    if (next - write > 60) { await new Promise(r => setTimeout(r, 50)); continue; }
    const i = next++; done.set(i, Buffer.from(await w.p.evaluate(t => window.__frame(t), from + i / fps), 'base64'));
    while (done.has(write)) { if (!ff.stdin.write(done.get(write))) await new Promise(r => ff.stdin.once('drain', r)); done.delete(write++); if (write % 90 === 0) console.log(`${write}/${total} ${((Date.now() - t0) / write).toFixed(0)}ms/frame`); }
  }
}));
ff.stdin.end(); await new Promise(r => ff.on('close', r));
fs.writeFileSync(out.replace(/\.mp4$/, '.srt'), meta.srt);
await Promise.all(ws.map(w => w.b.close())); console.log('wrote', path.relative(os.homedir(), out), (fs.statSync(out).size / 1e6).toFixed(1) + ' MB');
