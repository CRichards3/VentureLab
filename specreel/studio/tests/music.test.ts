import { describe, expect, it } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { DIRS, ORDER } from '../src/engine/directions/meta';
import { soundtrack, wav } from '../src/engine/music';
describe('soundtrack', () => {
  for (const d of ORDER) it(`${d}: right length, audible, never clipped, ends in silence`, () => {
    const spb = 60 / DIRS[d].bpm, beats = Math.round(12 / spb), dur = beats * spb, cues = [0, 0.25, 0.5, 0.72].map((x) => ({ start: Math.round(x * beats) * spb, type: 'x' })); const t = soundtrack(d, DIRS[d].bpm, dur, cues);
    let pk = 0, s = 0; for (const v of t.L) { expect(Number.isFinite(v)).toBe(true); pk = Math.max(pk, Math.abs(v)); s += v * v; } const rms = Math.sqrt(s / t.L.length); expect(t.L.length).toBe(Math.ceil(dur * 48000)); expect(pk).toBeLessThanOrEqual(0.93); expect(rms).toBeGreaterThan(0.05); expect(Math.abs(t.L[t.L.length - 1])).toBeLessThan(0.001);
    if (process.env.WAV) { mkdirSync(process.env.WAV, { recursive: true }); writeFileSync(`${process.env.WAV}/${d}.wav`, wav(t)); }
  }, 30000);
  it('is the same every time', () => { const a = soundtrack('parade', 116, 6, [{ start: 0, type: 'a' }, { start: 3, type: 'b' }]), b = soundtrack('parade', 116, 6, [{ start: 0, type: 'a' }, { start: 3, type: 'b' }]); expect(a.L.slice(1000, 1200)).toEqual(b.L.slice(1000, 1200)); });
});
