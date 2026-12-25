// @ts-nocheck: this test runs commands, and the project does not install the Node type package
/** Timed narration: the JSON export for every film, and the import of one finished WAV. Uses tones made here, never a voice. */
import { spawnSync } from 'node:child_process'; import { createHash } from 'node:crypto'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { linesFor, scriptIssues } from '../src/studio/episode.ts';
import { manifest, manifestIssues, revisionOf, saveManifest, variantsOf } from '../tools/narration.mjs';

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
