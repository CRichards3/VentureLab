// npm run render -- fixtures/ostrel-flask.json renders/ostrel-flask.mp4 [--fps 30] [--crf 18] [--workers 2] [--width 1080] [--draft]
// Draws every frame in headless Chromium with the same renderer as the preview, and pipes them to ffmpeg (H.264).
import { spawn } from 'node:child_process';
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { openEngine, readProject } from './lib.mjs';
const [file, outArg, ...rest] = process.argv.slice(2);
if (!file || !outArg) { console.error('Usage: npm run render -- project.json out.mp4 [--fps 30] [--crf 18] [--workers 2] [--width 1080] [--draft]'); process.exit(2); }
const o = (k, d) => { const i = rest.indexOf('--' + k); return i < 0 ? d : Number(rest[i + 1]); };
const fps = o('fps', 30), crf = o('crf', 18), n = o('workers', 2), width = o('width', 1080), out = resolve(outArg), project = readProject(file);
const ws = await Promise.all(Array.from({ length: n }, openEngine)); let ff, code = 0;
try {
  const info = (await Promise.all(ws.map((w) => w.page.evaluate((p) => window.specreel.load(p), project))))[0]; const draft = !info.ready;
  if (draft && !rest.includes('--draft')) { console.error(`Not rendered: ${info.open} line(s) make a claim with no fact behind it.\n${await ws[0].page.evaluate(() => window.specreel.claimSheet())}\nLink or remove them, or pass --draft to render with a DRAFT stamp.`); process.exitCode = 1; }
  else {
    mkdirSync(dirname(out), { recursive: true }); const total = Math.round(info.duration * fps), t0 = Date.now();
    ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', String(crf), '-maxrate', '6M', '-bufsize', '12M', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const closed = new Promise((r) => ff.on('close', r)); let dead = false; ff.on('close', () => { dead = true; }); ff.stdin.on('error', () => { dead = true; });
    const done = new Map(); let next = 0, write = 0, flushing = null;
    const flush = async () => { while (done.has(write) && !dead) { const b = done.get(write); done.delete(write++); if (!ff.stdin.write(b)) await new Promise((r) => { ff.stdin.once('drain', r); ff.once('close', r); }); if (write % 90 === 0) console.log(`${write}/${total}  ${((Date.now() - t0) / write).toFixed(0)} ms/frame`); } };
    await Promise.all(ws.map(async (w) => { while (next < total && !dead) { if (next - write > 40) { await new Promise((r) => setTimeout(r, 30)); continue; } const i = next++; const url = await w.page.evaluate(([t, width, draft]) => window.specreel.frame(t, { width, draft }), [i / fps, width, draft]); done.set(i, Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')); flushing ??= flush().finally(() => { flushing = null; }); } }));
    while (flushing) await flushing; await flush(); ff.stdin.end(); code = await closed; if (code) throw new Error(`ffmpeg stopped with code ${code}`);
    writeFileSync(out.replace(/\.mp4$/, '-claims.csv'), await ws[0].page.evaluate(() => window.specreel.claimSheet()));
    console.log(`${out}  ${info.duration.toFixed(2)} s, ${total} frames, ${(statSync(out).size / 1e6).toFixed(2)} MB${draft ? ', DRAFT' : ''}`);
  }
} finally { await Promise.all(ws.map((w) => w.browser.close())); }
