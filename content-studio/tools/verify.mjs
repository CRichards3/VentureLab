// node tools/verify.mjs <episode> [folder]
// Reads the finished files back: every frame and sound sample is decoded, and the captions seen in the picture are compared with the subtitle file.
import fs from 'node:fs'; import path from 'node:path'; import { spawn, spawnSync } from 'node:child_process'; import { root } from './browser.mjs';
const id = process.argv[2], dir = path.resolve(process.argv[3] ?? path.join(root, 'out', id, 'final')), { episode: e } = await import(path.join(root, `episodes/${id}/episode.ts`)), lib = await import(path.join(root, 'src/studio/episode.ts')), bad = [], ok = [], note = (c, m) => (c ? ok : bad).push(m);
const run = a => new Promise(done => { const x = spawn('ffmpeg', a), o = [], r = []; x.stdout.on('data', d => o.push(d)); x.stderr.on('data', d => r.push(d)); x.on('close', c => done({ code: c, out: Buffer.concat(o), err: Buffer.concat(r).toString() })); });
const secs = s => { const [h, m, x] = s.replace(',', '.').split(':').map(Number); return h * 3600 + m * 60 + x; }, plain = s => s.toLowerCase().replace(/\s+/g, ' ').trim();
const W = 108, H = 46; // the caption strip (y 1160 to 1620), one pixel in ten
const strip = f => run(['-v', 'error', '-i', f, '-an', '-vf', `crop=1080:460:0:1160,scale=${W}:${H}:flags=area,format=gray`, '-f', 'rawvideo', '-']);
const names = [id, ...e.openings.map(o => `${id}-${o.id}`)];
for (const [k, name] of names.entries()) {
  const v = k ? e.openings[k - 1].id : 'main', lines = lib.linesFor(e, v), F = f => path.join(dir, `${name}${f}`), frames = Math.round(e.duration * e.fps);
  const cues = fs.readFileSync(F('.srt'), 'utf8').trim().split(/\n\n+/).map(b => { const [, t, ...w] = b.split('\n'), [a, z] = t.split(' --> ').map(secs); return { a, z, w: w.join(' ') }; });
  note(plain(cues.map(c => c.w).join(' ')) === plain(lines.map(l => l.show ?? l.say).join(' ')), `${name}.srt: ${cues.length} captions hold every word of the ${lines.length} lines, in order`);
  note(cues.every((c, i) => c.z > c.a && (!i || c.a >= cues[i - 1].z - .002)) && cues.at(-1).z <= e.duration, `${name}.srt: no caption overlaps another; the last ends at ${cues.at(-1)?.z.toFixed(2)} s of ${e.duration} s`);
  note(cues.every(c => lines.some(l => c.a >= l.at - .05 && c.z <= l.to + .45)), `${name}.srt: every caption sits inside its own line's time`);
  const sheet = fs.readFileSync(F('-script.txt'), 'utf8').replace(/\s+/g, ' '); note(lines.every(l => sheet.includes(l.say)), `${name}-script.txt: holds all ${lines.length} spoken lines`);
  const files = ['-captioned.mp4', '-clean-silent.mp4', '-soundtrack.m4a'], dec = await Promise.all([...files.map(f => run(['-v', 'error', '-xerror', '-i', F(f), '-f', 'null', '-'])), strip(F(files[0])), strip(F(files[1]))]);
  files.forEach((f, i) => note(dec[i].code === 0 && !dec[i].err.trim(), `${name}${f}: decoded from start to end with no error${dec[i].err ? ': ' + dec[i].err.slice(0, 120) : ''}`));
  const A = dec[3].out, B = dec[4].out, n = Math.min(A.length, B.length) / (W * H); note(A.length === B.length && Math.abs(n - frames) <= 1, `${name}: ${n} frames in both videos (${frames} expected)`);
  const diff = i => { let s = 0; for (let k = i * W * H; k < (i + 1) * W * H; k++) if (Math.abs(A[k] - B[k]) > 40) s++; return s; }, on = Array.from({ length: n }, (_, i) => diff(i) > 6); let miss = [], extra = [];
  for (const c of cues) { const a = Math.ceil((c.a + .15) * e.fps), z = Math.floor((c.z - .05) * e.fps); for (let i = a; i < z; i++) if (!on[i]) { miss.push(c.w); break; } }
  for (let i = 0; i < n; i++) { const t = i / e.fps; if (on[i] && !cues.some(c => t >= c.a - .05 && t <= c.z + .05)) extra.push(t.toFixed(2)); }
  note(!miss.length, miss.length ? `${name}: caption not seen in the picture: ${miss.join(' | ')}` : `${name}: all ${cues.length} captions are in the picture at the times in the subtitle file`); note(!extra.length, extra.length ? `${name}: caption still showing at ${extra.slice(0, 5)}` : `${name}: no caption shows outside its time`);
}
console.log(`${bad.length ? `**${bad.length} to fix**\n\n${bad.map(x => '- ' + x).join('\n')}\n\n` : ''}${ok.map(x => '- ' + x).join('\n')}`); if (bad.length) process.exitCode = 2;
