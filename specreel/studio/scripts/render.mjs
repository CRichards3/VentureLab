// npm run render -- project.json [--out folder] [--formats 9:16,1:1] [--direction salon] [--seed 2] [--duration 10]
//                   [--scale 1] [--samples 4] [--workers 2] [--silent-copy] [--stills 0] [--stills-only] [--no-poster] [--recompose]
// Same engine as the studio, frame by frame, through ffmpeg: H.264 + AAC, which every ad platform takes.
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fromData, openPage, readProject, serve } from './lib.mjs';
const [file, ...rest] = process.argv.slice(2), o = (k, d) => { const i = rest.indexOf('--' + k); return i < 0 ? d : rest[i + 1]; }, has = (k) => rest.includes('--' + k);
if (!file || !existsSync(file)) { console.error('Usage: npm run render -- path/to/project.json [--out folder] [--formats 9:16,1:1,4:5,16:9]'); process.exit(2); }
try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); } catch { console.error('ffmpeg is needed for this command (Mac: brew install ffmpeg). The studio exports without it.'); process.exit(2); }
const base = readProject(file), out = resolve(o('out', join(dirname(file), 'out'))), formats = o('formats', base.look.format).split(','), scale = +o('scale', 1), samples = +o('samples', 4), workers = +o('workers', 2), name0 = o('name', basename(dirname(resolve(file))));
let re = has('recompose'); for (const k of ['direction']) if (o(k)) { base.look[k] = o(k); re = true; } for (const k of ['seed', 'duration']) if (o(k)) { base.look[k] = +o(k); re = true; }
mkdirSync(out, { recursive: true }); const s = await serve(), pages = await Promise.all(Array.from({ length: workers }, () => openPage(s.url)));
const ff = (args, input) => { const c = spawn('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...args], { stdio: [input ? 'pipe' : 'ignore', 'inherit', 'inherit'] }); c.done = once(c, 'close').then(([code]) => { if (code) throw new Error('ffmpeg failed with code ' + code); }); return c; };
try {
  for (const format of formats) {
    const p = structuredClone(base); p.look.format = format; const name = `${name0}-${format.replace(':', 'x')}`, mp4 = join(out, name + '.mp4'), wav = join(out, name + '.wav'), tmp = join(out, name + '.tmp.mp4'), t0 = Date.now();
    const infos = await Promise.all(pages.map(({ page }) => page.evaluate(([p, re]) => window.specreel.load(p, { recompose: re }), [p, re]))), info = infos[0], w = Math.round((info.W * scale) / 2) * 2, N = info.frames;
    const pictures = async () => {
      const shot = (t) => pages[0].page.evaluate(([t, w]) => window.specreel.still(t, w, 'image/jpeg', 0.92), [t, w]).then(fromData);
      if (!has('no-poster')) writeFileSync(join(out, name + '.jpg'), await shot(info.spans[0].still));
      const st = +o('stills', has('stills-only') ? 99 : 0); for (const [i, x] of info.spans.entries()) if (i < st) writeFileSync(join(out, `${name}-still-${i + 1}.jpg`), await shot(x.still));
    };
    if (has('stills-only')) { await pictures(); console.log(`${name}: poster and stills`); continue; }
    const v = ff(['-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '30', '-i', '-', '-vf', 'scale=in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', o('crf', '17'), '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', tmp], true);
    let next = 0, wrote = 0; const wait = new Map(); const flush = async () => { while (wait.has(wrote)) { const b = wait.get(wrote); wait.delete(wrote); wrote++; if (!v.stdin.write(b)) await once(v.stdin, 'drain'); } }; let chain = Promise.resolve();
    await Promise.all(pages.map(async ({ page }) => { while (next < N) { const i = next++; const u = await page.evaluate(([i, w, n]) => window.specreel.frame(i, w, n), [i, w, samples]); wait.set(i, fromData(u)); chain = chain.then(flush); if (process.stdout.isTTY) process.stdout.write(`\r${name} ${wrote}/${N}`); } })); await chain; v.stdin.end(); await v.done;
    if (p.look.music) { writeFileSync(wav, Buffer.from(await pages[0].page.evaluate(() => window.specreel.sound()), 'base64')); await ff(['-i', tmp, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', mp4]).done; if (has('silent-copy')) await ff(['-i', tmp, '-c', 'copy', '-movflags', '+faststart', join(out, name + '-silent.mp4')]).done; rmSync(wav); } else await ff(['-i', tmp, '-c', 'copy', '-movflags', '+faststart', mp4]).done; rmSync(tmp);
    await pictures();
    console.log(`\r${mp4}  ${info.dur.toFixed(1)} s, ${N} frames, ${(readFileSync(mp4).length / 1e6).toFixed(1)} MB, rendered in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
} finally { await Promise.all(pages.map(({ b }) => b.close())); s.stop(); }
