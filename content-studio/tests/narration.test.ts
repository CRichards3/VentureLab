// @ts-nocheck: this test runs commands, and the project does not install the Node type package
/** Timed narration: the JSON export for every film, and the import of one finished WAV. Uses tones made here, never a voice. */
import { spawnSync } from 'node:child_process'; import { createHash } from 'node:crypto'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { linesFor, scriptIssues, srt } from '../src/studio/episode.ts';
import { checkVoice, isWav, manifest, manifestIssues, RATE, readManifest, revisionOf, saveManifest, variantsOf } from '../tools/narration.mjs';

const root = path.resolve(import.meta.dirname, '..'), IDS = ['coffee', 'gym', 'cinema', 'trillion', 'cloud', 'voyager'], EP = {};
for (const i of IDS) EP[i] = (await import(`../episodes/${i}/episode.ts`)).episode;
const studio = (...a) => { const r = spawnSync('node', ['tools/studio.mjs', ...a], { cwd: root, encoding: 'utf8', maxBuffer: 1e8 }); return { code: r.status, out: r.stdout, text: r.stdout + r.stderr }; };
let tmp = ''; beforeAll(() => { tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-narration-')); }); afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));

describe('the JSON export', () => {
  for (const id of IDS) it(`${id}: every opening gives a sound manifest that matches the script`, () => {
    const e = EP[id], revs = new Set();
    for (const v of variantsOf(e)) {
      const r = studio('cues', id, '--v', v); expect(r.code, r.text).toBe(0); const m = JSON.parse(r.out), L = linesFor(e, v);
      expect(manifestIssues(m)).toEqual([]); expect(scriptIssues(L, e.duration)).toEqual([]); expect([m.episode, m.variant, m.duration]).toEqual([id, v, e.duration]);
      expect(m.cues.map(c => c.text)).toEqual(L.map(l => l.say)); m.cues.forEach((c, i) => { expect(c.start).toBeCloseTo(L[i].at, 3); expect(c.end).toBeCloseTo(L[i].to, 3); }); revs.add(m.revision);
    } expect(revs.size).toBe(variantsOf(e).length);
  }, 60000);
  it('the revision follows words, times, length and opening, and nothing else', () => {
    const e = EP.coffee, r = manifest(e).revision, line = f => ({ ...e, lines: e.lines.map((l, i) => i === 17 ? { ...l, ...f(l) } : l) }); expect(manifest(e).revision).toBe(r); expect(r).toMatch(/^[0-9a-f]{16}$/);
    for (const x of [line(l => ({ say: l.say + ' Really.' })), line(l => ({ at: l.at + .1 })), line(l => ({ to: l.to - .1 })), { ...e, duration: 56 }]) expect(manifest(x).revision).not.toBe(r);
    expect(manifest(line(() => ({ show: 'A caption fix' }))).revision).toBe(r); expect(manifest({ ...e, title: 'New title' }).revision).toBe(r); expect(manifest(e, 'guess').revision).not.toBe(r);
  });
  it('a broken or edited manifest is caught', () => {
    const m = manifest(EP.coffee), but = f => { const c = structuredClone(m); f(c); return manifestIssues(c).join('; '); };
    expect(but(c => { c.cues[3].text = 'Other words.'; })).toContain('edited after it was exported'); expect(but(c => { c.cues[3].start = c.cues[2].start; })).toContain('cue 4 starts before'); expect(but(c => { c.cues.at(-1).end = 99; })).toContain('runs past the end'); expect(but(c => { c.cues = []; })).toContain('no cues'); expect(but(c => { c.schema = 'x'; })).toContain('not a narration file'); expect(manifestIssues(null).length).toBe(1);
    const c = structuredClone(m); c.cues[0].end = c.cues[0].start; c.revision = revisionOf(c); expect(manifestIssues(c).join()).toContain('cue 1 has bad times');
  });
  it('saves to a file, and never writes over anything else', () => {
    const f = path.join(tmp, 'new folder/coffee.json'); expect(studio('cues', 'coffee', '--file', f).code).toBe(0); expect(JSON.parse(fs.readFileSync(f, 'utf8'))).toEqual(manifest(EP.coffee)); expect(studio('cues', 'coffee', '--v', 'guess', '--file', f).code).toBe(0); expect(JSON.parse(fs.readFileSync(f, 'utf8')).variant).toBe('guess');
    const mine = path.join(tmp, 'mine.json'), w = path.join(tmp, 'voice.wav'); for (const x of [mine, w]) { fs.writeFileSync(x, 'precious'); const r = studio('cues', 'coffee', '--file', x); expect(r.code).toBe(1); expect(r.text).toContain('Nothing was written'); expect(fs.readFileSync(x, 'utf8')).toBe('precious'); } expect(() => saveManifest(manifest(EP.gym), mine)).toThrow();
    expect(studio('cues', 'coffee', '--v', 'nope').text).toContain('It has: main, guess, nothing'); expect(studio('cues', 'nofilm').code).toBe(1);
  }, 60000);
});

/** A rising tone inside each cue, so any shift in time can be measured. Not a voice. */
const tones = (cues, total, shift = 0, skip = 0) => { const x = new Int16Array(Math.round(total * RATE)); cues.forEach((c, k) => { if (c.index === skip) return; const d = (c.end - c.start) * .92, s = Math.round((c.start + shift) * RATE); for (let i = 0; i < d * RATE; i++) { const t = i / RATE, j = s + i; if (j >= 0 && j < x.length) x[j] = 9000 * Math.sin(2 * Math.PI * ((300 + k * 17) * t + 260 * t * t)) * Math.min(1, t * 80, (d - t) * 80); } }); return x; };
const wav = (file, x, ch = 1) => { const n = x.length * ch, b = Buffer.alloc(44 + n * 2); b.write('RIFF'); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(ch, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2 * ch, 28); b.writeUInt16LE(2 * ch, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) b.writeInt16LE(x[Math.floor(i / ch)], 44 + i * 2); fs.writeFileSync(file, b); return file; };
const hash = f => createHash('sha256').update(fs.readFileSync(f)).digest('hex'), M = manifest(EP.coffee), T = M.duration;

describe('checking a finished WAV', () => {
  for (const id of IDS) it(`${id}: a tone on every cue is accepted for every opening`, () => { for (const v of variantsOf(EP[id])) { const m = manifest(EP[id], v), c = checkVoice(tones(m.cues, m.duration), m); expect(c.stop).toBe(''); expect(c.warn).toEqual([]); } }, 60000);
  it('length: 0.04 s off is fine, 0.06 s is not, in both directions', () => { for (const [d, ok] of [[.04, 1], [-.04, 1], [.06, 0], [-.06, 0], [1, 0], [-1, 0]]) { const s = checkVoice(tones(M.cues, T + d), M).stop; ok ? expect(s).toBe('') : expect(s).toContain(d > 0 ? 'too long' : 'too short'); } });
  it('pauses and short or late words inside a line are fine; a whole file one second out is not, for every film', () => {
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const talk = (m, shift) => { const x = new Int16Array(m.duration * RATE); for (const c of m.cues) { let t = c.start + rnd() * .12; const end = Math.min(c.end, t + (c.end - c.start) * (.7 + rnd() * .3)); while (t < end) { const w = Math.min(end - t, .25 + rnd() * 1.2); for (let i = Math.round((t + shift) * RATE); i < (t + shift + w) * RATE; i++) if (i >= 0 && i < x.length) x[i] = 8000 * Math.sin(i * .03); t += w + .05 + rnd() * .2; } } return x; };
    for (const id of IDS) for (const v of variantsOf(EP[id])) { const m = manifest(EP[id], v); for (let k = 0; k < 4; k++) expect(checkVoice(talk(m, 0), m).stop, `${id} ${v}`).toBe(''); expect(checkVoice(talk(m, 1), m).stop, `${id} ${v}`).toMatch(/late|No speech/); expect(checkVoice(talk(m, -1), m).stop, `${id} ${v}`).toMatch(/early|No speech/); }
  }, 60000);
  it('right length but shifted, silent, or a line missing', () => { for (const s of [.8, -.8, 2]) expect(checkVoice(tones(M.cues, T, s), M).stop, String(s)).toContain('does not line up'); expect(checkVoice(new Int16Array(T * RATE), M).stop).toContain('silent'); expect(checkVoice(tones(M.cues, T, 0, 18), M).stop).toContain('line 18'); expect(checkVoice(tones(M.cues, T, .15), M).stop).toBe(''); });
  it('an old revision, another film or opening, and an edited file are refused', () => {
    const f = path.join(tmp, 'cues.json'), put = m => fs.writeFileSync(f, JSON.stringify(m)); put(M); expect(readManifest(f, EP.coffee).revision).toBe(M.revision); expect(() => readManifest(f, EP.gym)).toThrow('is for "coffee"'); expect(() => readManifest(f, EP.coffee, 'guess')).toThrow('for the opening "main"');
    const old = structuredClone(M); old.cues[17].text = 'An earlier script.'; put(old); expect(() => readManifest(f, EP.coffee)).toThrow('edited after'); old.revision = revisionOf(old); put(old); expect(() => readManifest(f, EP.coffee)).toThrow(/Wrong script revision[\s\S]*line 18/);
  });
});
const ready = !spawnSync('ffmpeg', ['-version']).error && !spawnSync('ffprobe', ['-version']).error;
describe.skipIf(!ready)('the narrate command, on Coffee (needs ffmpeg)', () => {
  let out, desk, cues, fin; const go = (f, ...x) => studio('narrate', 'coffee', f, '--cues', cues, '--out', out, ...x);
  beforeAll(() => { out = path.join(tmp, 'out'); desk = path.join(tmp, 'desk'); fin = path.join(out, 'coffee/final'); fs.mkdirSync(fin, { recursive: true }); fs.mkdirSync(desk); cues = path.join(desk, 'coffee.json'); fs.mkdirSync(path.join(desk, 'lines')); fs.writeFileSync(path.join(desk, 'lines/01.wav'), 'x'); saveManifest(M, cues); });
  it('refuses a bad input before touching anything', () => {
    const old = path.join(fin, 'coffee-VOICED-captioned.mp4'); fs.writeFileSync(old, 'earlier export'); const inn = wav(path.join(fin, 'voice.wav'), tones(M.cues, T)), link = path.join(desk, 'link.wav'); fs.symlinkSync(inn, link);
    const short = wav(path.join(desk, 'short.wav'), tones(M.cues, T - .5)), fake = path.join(desk, 'fake.wav'); fs.writeFileSync(fake, 'not sound at all'); expect(isWav(short)).toBe(true);
    const stale = structuredClone(M); stale.cues[0].text = 'Old.'; stale.revision = revisionOf(stale); const sf = path.join(desk, 'stale.json'); fs.writeFileSync(sf, JSON.stringify(stale)); const good = wav(path.join(desk, 'good.wav'), tones(M.cues, T));
    for (const [f, why, ...x] of [[inn, 'Copy your recording somewhere else'], [link, 'Copy your recording somewhere else'], [short, 'too short'], [fake, 'is not a WAV'], [path.join(desk, 'lines'), 'Give one WAV file, not a folder'], [good, 'Wrong script revision', '--cues', sf], [good, 'for the opening "main"', '--v', 'guess'], [path.join(desk, 'none.wav'), 'No recording at'], [good, 'No picture yet']]) {
      const h = fs.existsSync(f) && fs.statSync(f).isFile() ? hash(f) : '', r = x[0] === '--cues' ? studio('narrate', 'coffee', f, ...x, '--out', out) : go(f, ...x); expect(r.code, why).toBe(1); expect(r.text).toContain(why); if (h) expect(hash(f)).toBe(h); expect(fs.readFileSync(old, 'utf8')).toBe('earlier export'); expect(fs.readdirSync(fin).sort()).toEqual(['coffee-VOICED-captioned.mp4', 'voice.wav']);
    } fs.rmSync(old); fs.rmSync(inn);
  }, 120000);
  it('adds a good WAV without moving it, lowers the music, keeps the captions and leaves the WAV alone', () => {
    const x = tones(M.cues, T), f = wav(path.join(desk, 'stereo.wav'), x, 2), h = hash(f); expect(spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=s=1080x1920:r=30:d=55', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', path.join(fin, 'coffee-clean-silent.mp4')]).status).toBe(0);
    const r = go(f); expect(r.code, r.text).toBe(0); expect(hash(f)).toBe(h); expect(r.text).toContain(M.revision); const db = +/Music under speech: (-?[\d.]+) dB/.exec(r.text)[1]; expect(db).toBeLessThan(-3);
    expect(fs.readFileSync(path.join(fin, 'coffee-VOICED.srt'), 'utf8')).toBe(srt(EP.coffee.lines));
    for (const k of ['captioned', 'clean']) {
      const v = path.join(fin, `coffee-VOICED-${k}.mp4`), p = JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type', '-of', 'json', v], { encoding: 'utf8' }).stdout); expect(Math.abs(+p.format.duration - T)).toBeLessThan(.05); expect(p.streams.length).toBe(2); expect(spawnSync('ffmpeg', ['-v', 'error', '-xerror', '-i', v, '-f', 'null', '-'], { encoding: 'utf8' }).stderr).toBe('');
      // Slide the film's sound against the WAV, once near the start and once near the end. The best match must be within 2 ms of no shift.
      const o = spawnSync('ffmpeg', ['-v', 'error', '-i', v, '-map', '0:a', '-ac', '1', '-ar', String(RATE), '-f', 's16le', '-'], { maxBuffer: 1e8 }).stdout; for (const c of [M.cues[0], M.cues.at(-1)]) { const s = Math.round(c.start * RATE), n = Math.round((c.end - c.start) * RATE * .92); let best = -Infinity, lag = 0; for (let d = -2400; d <= 2400; d += 4) { let k = 0; for (let i = 0; i < n; i += 5) { const j = (s + i + d) * 2; if (j >= 0 && j + 1 < o.length) k += x[s + i] * o.readInt16LE(j); } if (k > best) { best = k; lag = d; } } expect(Math.abs(lag) / RATE, `${k} line ${c.index}`).toBeLessThan(.002); }
    }
  }, 240000);
});
