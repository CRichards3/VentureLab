// @ts-nocheck: this test runs commands, and the project does not install the Node type package
/** The voice command, run for real on tones made here. Nobody's voice is stored in this folder. */
import { spawnSync } from 'node:child_process'; import { createHash } from 'node:crypto'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { episode as coffee } from '../episodes/coffee/episode.ts';
import { srt } from '../src/studio/episode.ts';
import { cutOff, fitLines, recordingFiles } from '../tools/recording.mjs';

const root = path.resolve(import.meta.dirname, '..'), L = coffee.lines, RATE = 16000;
const ready = !spawnSync('ffmpeg', ['-version']).error && !spawnSync('ffprobe', ['-version']).error;
/** A 16-bit WAV with a buzzing tone for each [start, length], and faint hiss between. */
const wav = (file: string, spans: [number, number][], total: number) => {
  const n = Math.round(total * RATE), b = Buffer.alloc(44 + n * 2); b.write('RIFF'); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  const x = new Float32Array(n); for (const [s, d] of spans) for (let i = Math.round(s * RATE); i < Math.min(n, Math.round((s + d) * RATE)); i++) { const t = i / RATE; for (let h = 1; h < 9; h++) x[i] += .22 / h * Math.sin(2 * Math.PI * 140 * h * t) * (.75 + .25 * Math.sin(2 * Math.PI * 5 * t)); }
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i] + .0006 * Math.sin(i * i * .37))) * 32000), 44 + i * 2); fs.writeFileSync(file, b);
};
/** One take: each line read in 85% of its slot, one second apart. `long` stretches chosen lines, counted from 1. */
const take = (file: string, long: Record<number, number> = {}) => { let t = .6; const s: [number, number][] = L.map((l, i) => { const d = long[i + 1] ?? (l.to - l.at) * .85, r: [number, number] = [t, d]; t += d + 1; return r; }); wav(file, s, t); };
const hash = (f: string) => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
let tmp = '', out = ''; const run = (rec: string, ...more: string[]) => { const r = spawnSync('node', ['tools/studio.mjs', 'voice', 'coffee', rec, '--out', out, ...more], { cwd: root, encoding: 'utf8' }); return { code: r.status, text: r.stdout + r.stderr }; };
beforeAll(() => { tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-test-')); out = path.join(tmp, 'out'); fs.mkdirSync(path.join(out, 'coffee/voice'), { recursive: true }); fs.mkdirSync(path.join(out, 'coffee/final'), { recursive: true }); fs.mkdirSync(path.join(tmp, 'desk')); });
afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));
const desk = (f: string) => path.join(tmp, 'desk', f), work = (f: string) => path.join(out, 'coffee', f);

describe('fitting lines', () => {
  const same = () => L.map(l => ({ f: 'x', a: 0, d: (l.to - l.at) * .9 }));
  it('a natural reading keeps every cue', () => { const f = fitLines(L, same(), 55); f.placed.forEach((p: { at: number }, i: number) => expect(p.at).toBe(L[i].at)); expect(f.late).toEqual([]); expect(cutOff(f, L, same(), 55)).toBe(''); });
  it('an overlong last line is named, with how long it may be', () => { const c = same(); c[19].d = 7; const m = cutOff(fitLines(L, c, 55), L, c, 55); expect(m).toContain('line 20 would be cut off'); expect(m).toContain('7.0 s long. It has to be 4.3 s or less'); expect(m).toContain('record line 20 again'); });
  it('a long line that pushes the end off is named too', () => { const c = same(); c[16].d = 9; c[17].d = 9; const m = cutOff(fitLines(L, c, 55), L, c, 55); expect(m).toContain('line 18 would be cut off'); expect(m).toContain('Line 17 is too long and pushes everything after it: 9.0 s'); expect(m).toContain('record line 17 and line 18 again'); });
  it('a long line in the middle that still fits is only a warning', () => { const c = same(); c[8].d = 4; const f = fitLines(L, c, 55); expect(f.late[0].line).toBe(9); expect(cutOff(f, L, c, 55)).toBe(''); });
});
describe('recordings are refused in the folder the tool writes over', () => {
  it('a file in it, a link to it, a second name for it, a link to its folder, and a folder holding a link', () => {
    const inn = work('voice/take.wav'); fs.writeFileSync(inn, 'my only copy'); const h = hash(inn);
    fs.symlinkSync(inn, desk('link.wav')); fs.linkSync(inn, desk('second-name.wav')); fs.symlinkSync(work('voice'), desk('folder')); fs.mkdirSync(desk('lines')); fs.symlinkSync(inn, desk('lines/01.wav'));
    for (const p of [inn, work('voice'), path.join(out, 'coffee/final/../voice/take.wav'), desk('link.wav'), desk('second-name.wav'), desk('folder/take.wav'), desk('folder'), desk('lines')]) expect(() => recordingFiles(p, work('')), p).toThrow(/Copy your recording somewhere else/);
    expect(hash(inn)).toBe(h);
  });
  it('a similar folder name is fine, and lines sort by number', () => { fs.mkdirSync(path.join(out, 'coffee-lines')); for (const f of ['10.m4a', '2.m4a', '1.m4a', 'notes.txt', '._1.m4a']) fs.writeFileSync(path.join(out, 'coffee-lines', f), ''); expect(recordingFiles(path.join(out, 'coffee-lines'), work('')).files.map((f: string) => path.basename(f))).toEqual(['1.m4a', '2.m4a', '10.m4a']); });
  it('a missing file says so', () => expect(() => recordingFiles(desk('nope.m4a'), work(''))).toThrow(/No recording at/));
});
describe.skipIf(!ready)('the voice command (needs ffmpeg)', () => {
  it('refuses a recording in its own folder and leaves it alone', () => { const f = work('voice/real.wav'); take(f); const h = hash(f), r = run(f); expect(r.code).toBe(1); expect(r.text).toContain('Copy your recording somewhere else'); expect(hash(f)).toBe(h); }, 60000);
  it('stops before exporting when the last line is too long, and keeps an earlier export', () => {
    const f = desk('long.wav'), old = work('final/coffee-VOICED-captioned.mp4'); take(f, { 20: 7 }); fs.writeFileSync(old, 'earlier export'); const h = hash(f), r = run(f);
    expect(r.code, r.text).toBe(1); expect(r.text).toContain('line 20 would be cut off'); expect(r.text).toContain('record line 20 again'); expect(hash(f)).toBe(h); expect(fs.readFileSync(old, 'utf8')).toBe('earlier export'); fs.rmSync(old);
  }, 60000);
  it('exports picture, captions and sound from a good take, and changes nothing of yours', () => {
    const f = desk('good.wav'), other = work('voice/keep-me.wav'); take(f); fs.writeFileSync(other, 'left here by an older version'); const h = hash(f), h2 = hash(other);
    const pic = work('final/coffee-clean-silent.mp4'); expect(spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=s=1080x1920:r=30:d=55', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', pic]).status).toBe(0);
    const r = run(f); expect(r.code, r.text).toBe(0); expect(hash(f)).toBe(h); expect(hash(other)).toBe(h2);
    for (const k of ['captioned', 'clean']) { const v = work(`final/coffee-VOICED-${k}.mp4`), p = JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type', '-of', 'json', v], { encoding: 'utf8' }).stdout); expect(Math.abs(+p.format.duration - 55)).toBeLessThan(.12); expect(p.streams.map((s: { codec_type: string }) => s.codec_type).sort()).toEqual(['audio', 'video']); const d = spawnSync('ffmpeg', ['-v', 'error', '-i', v, '-f', 'null', '-'], { encoding: 'utf8' }); expect(d.status).toBe(0); expect(d.stderr).toBe(''); }
    const got = fs.readFileSync(work('final/coffee-VOICED.srt'), 'utf8'); expect(got.split('\n\n').length).toBe(srt(L).split('\n\n').length); expect(got).toContain('before tax'); const last = [...got.matchAll(/--> (\d\d):(\d\d):(\d\d),(\d{3})/g)].at(-1)!; expect(+last[2] * 60 + +last[3] + +last[4] / 1000).toBeLessThan(55);
  }, 240000);
});
