import { describe, expect, it } from 'vitest';
import { bezier, clamp, ease, seg, spring } from '../src/engine/easing';
import { contrast, inkOn, readable } from '../src/engine/color';
import { floodAlpha } from '../src/engine/loader';
import { fitText, wrap, type Measure } from '../src/engine/text';
import { caps } from '../src/engine/fonts';
import { at, fitDurations, frameCount, MAX_SCENE, MIN_SCENE, place, readingTime, reorder, tooFast, totalDuration } from '../src/engine/timeline';
import { buildStoryboard, headline, makeScene, parseSpec } from '../src/engine/storyboard';
import { checkProject } from '../src/engine/claims';
import { cover, splitFigure } from '../src/engine/render/stage';
import { fx } from './fx';
import type { Scene } from '../src/engine/types';


const NAMES = ['ostrel-flask', 'pellam-lamp', 'karsk-pack'];
const sc = (d: number, tr: Scene['transition'] = 'shove'): Scene => ({ id: `s${d}`, type: 'reveal', layout: 'a', duration: d, transition: tr, photoIds: [], crop: { x: 0.5, y: 0.5, zoom: 1 }, lines: [] });

describe('easing', () => {
  it('every curve starts at 0, ends at 1 and clamps outside', () => { for (const f of Object.values(ease)) { expect(f(0)).toBeCloseTo(0, 5); expect(f(1)).toBeCloseTo(1, 5); expect(f(-3)).toBeCloseTo(0, 5); expect(f(4)).toBeCloseTo(1, 5); } });
  it('curves never go backwards', () => { for (const f of Object.values(ease)) for (let i = 0; i < 100; i++) expect(f((i + 1) / 100)).toBeGreaterThanOrEqual(f(i / 100) - 1e-6); });
  it('bezier matches the linear case', () => { const f = bezier(0.25, 0.25, 0.75, 0.75); for (const x of [0.1, 0.37, 0.8]) expect(f(x)).toBeCloseTo(x, 3); });
  it('spring overshoots, then settles on 1', () => { let max = 0; for (let t = 0; t < 1; t += 0.01) max = Math.max(max, spring(t)); expect(max).toBeGreaterThan(1.02); expect(spring(3)).toBeCloseTo(1, 3); expect(spring(-1)).toBe(0); });
  it('seg windows time', () => { expect(seg(0.9, 1, 1)).toBe(0); expect(seg(2, 1, 1)).toBe(1); expect(seg(1.5, 1, 1, ease.linear)).toBeCloseTo(0.5); expect(seg(1, 1, 0)).toBe(1); expect(clamp(7, 0, 5)).toBe(5); });
});

describe('timeline', () => {
  const s = [sc(2, 'cut'), sc(3), sc(1.5, 'cut')];
  it('places scenes end to end', () => { expect(place(s).map((p) => [p.start, p.end])).toEqual([[0, 2], [2, 5], [5, 6.5]]); expect(totalDuration(s)).toBe(6.5); expect(frameCount(s)).toBe(195); });
  it('keeps the outgoing scene running under a transition, then drops it', () => { const a = at(s, 2.2)!; expect(a.cur.index).toBe(1); expect(a.prev?.index).toBe(0); expect(a.prevLocal).toBeCloseTo(2.2); expect(a.mix).toBeGreaterThan(0); expect(a.mix).toBeLessThan(1); expect(at(s, 3)!.prev).toBeUndefined(); });
  it('a cut has no overlap', () => { expect(at(s, 5.01)!.prev).toBeUndefined(); expect(at(s, 5.01)!.mix).toBe(1); });
  it('clamps before the start and past the end', () => { expect(at(s, -1)!.cur.index).toBe(0); expect(at(s, 99)!.cur.index).toBe(2); expect(at([], 1)).toBeNull(); });
  it('fits a target length inside per-scene limits', () => { const f = fitDurations([sc(1.6), sc(4), sc(2), sc(3)], 15); expect(totalDuration(f)).toBeCloseTo(15, 0); for (const x of f) { expect(x.duration).toBeGreaterThanOrEqual(MIN_SCENE); expect(x.duration).toBeLessThanOrEqual(MAX_SCENE); } expect(totalDuration(fitDurations([sc(2)], 60))).toBe(MAX_SCENE); });
  it('reorders without touching the original', () => { const l = [1, 2, 3]; expect(reorder(l, 0, 2)).toEqual([2, 3, 1]); expect(l).toEqual([1, 2, 3]); expect(reorder(l, 0, 9)).toBe(l); });
});

describe('text fitting', () => {
  const m: Measure = (s, f) => s.length * f.size * 0.5; const font = { family: 'x', weight: 700 };
  it('wraps to the fewest lines and balances them', () => { const l = wrap('one two three four five six', 14, (s) => s.length); expect(l).toHaveLength(2); expect(Math.abs(l[0]!.length - l[1]!.length)).toBeLessThan(5); expect(l.join(' ')).toBe('one two three four five six'); });
  it('uses the biggest size that fits', () => { const f = fitText('Hello there', font, { maxW: 500, maxH: 200, max: 400, min: 20, lines: 2 }, m); expect(f.fits).toBe(true); const g = fitText('Hello there', font, { maxW: 500, maxH: 200, max: f.size + 2, min: f.size + 2, lines: 2 }, m); expect(g.fits).toBe(false); });
  it('reports overflow instead of shrinking past the minimum', () => { const f = fitText('Supercalifragilistic', font, { maxW: 100, maxH: 60, max: 90, min: 40 }, m); expect(f.fits).toBe(false); expect(f.size).toBe(40); });
  it('handles empty text', () => expect(fitText('  ', font, { maxW: 10, maxH: 10, max: 9, min: 4 }, m).lines).toEqual([]));
  it('capitals leave units alone', () => { expect(caps('Holds 750 ml of water')).toBe('HOLDS 750 ml OF WATER'); expect(caps('365 g')).toBe('365 g'); expect(caps('a g string')).toBe('A G STRING'); });
  it('splits the figure from its unit', () => { expect(splitFigure('24 hours')).toEqual(['24', 'hours']); expect(splitFigure('2700–5000 K')).toEqual(['2700–5000', 'K']); expect(splitFigure('$38')).toEqual(['$38', '']); expect(splitFigure('Solid brass')).toEqual(['Solid brass', '']); });
});

describe('colour and crop', () => {
  it('replaces unreadable text colours', () => { expect(contrast(inkOn('#ffffff', '#eeeeee'), '#ffffff')).toBeGreaterThan(4.5); expect(inkOn('#123a30', '#fff6e9')).toBe('#fff6e9'); for (const bg of ['#777777', '#ffc02e', '#1d2a30', '#d9480f']) expect(contrast(readable('#b9760f', bg), bg)).toBeGreaterThanOrEqual(4.5); });
  it('crops never leave the photo and keep the focal point inside', () => { for (const f of [{ x: 0, y: 0 }, { x: 0.9, y: 0.2 }, { x: 1, y: 1 }]) for (const z of [1, 1.6, 3]) { const c = cover({ w: 1200, h: 800 }, 9 / 16, z, f); expect(c.sx).toBeGreaterThanOrEqual(0); expect(c.sy).toBeGreaterThanOrEqual(0); expect(c.sx + c.sw).toBeLessThanOrEqual(1200.01); expect(c.sy + c.sh).toBeLessThanOrEqual(800.01); expect(f.x * 1200).toBeGreaterThanOrEqual(c.sx - 0.01); expect(f.x * 1200).toBeLessThanOrEqual(c.sx + c.sw + 0.01); } });
  const img = (fn: (x: number, y: number) => number) => { const d = new Uint8ClampedArray(20 * 20 * 4); for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) { const v = fn(x, y); d.set([v, v, v, 255], (y * 20 + x) * 4); } return d; };
  it('background clearing changes only transparency and leaves enclosed white alone', () => { const ring = (x: number, y: number) => (x > 4 && x < 15 && y > 4 && y < 15 ? (x > 8 && x < 11 && y > 8 && y < 11 ? 255 : 40) : 255); const d = img(ring), before = d.slice(); const r = floodAlpha(d, 20, 20, 20)!; expect(r).toBeCloseTo(0.75, 1); expect(d[3]).toBe(0); expect(d[(9 * 20 + 9) * 4 + 3]).toBe(255); for (let i = 0; i < d.length; i++) if (i % 4 !== 3) expect(d[i]).toBe(before[i]); });
  it('refuses a busy background', () => expect(floodAlpha(img((x, y) => (x * 37 + y * 91) % 255), 20, 20, 20)).toBeNull());
});

describe('storyboard builder', () => {
  it('is deterministic', () => { const p = fx('ostrel-flask'); expect(JSON.stringify(buildStoryboard(p, 15))).toBe(JSON.stringify(buildStoryboard(structuredClone(p), 15))); });
  it.each(NAMES)('%s: a fresh build passes its own claim check, opens on the reveal and ends on the offer', (n) => { for (const len of [10, 15, 20, 25]) { const p = fx(n); p.scenes = buildStoryboard(p, len); const r = checkProject(p); expect(r.lines.filter((l) => ['blocked', 'unlinked'].includes(l.status)).map((l) => l.line.text)).toEqual([]); expect(p.scenes[0]!.type).toBe('reveal'); expect(p.scenes.at(-1)!.type).toBe('offer'); expect(Math.abs(totalDuration(p.scenes) - len)).toBeLessThan(1.6); if (len >= 15) expect(p.scenes.filter(tooFast)).toEqual([]); expect(new Set(p.scenes.flatMap((s) => s.lines.map((l) => l.id))).size).toBe(p.scenes.flatMap((s) => s.lines).length); } });
  it('drops scenes rather than rushing them when time is short', () => { const p = fx('ostrel-flask'); expect(buildStoryboard(p, 10).length).toBeLessThan(buildStoryboard(p, 25).length); });
  it('only makes scenes the facts can support', () => { const p = fx('ostrel-flask'); p.facts = p.facts.filter((f) => !['dimension', 'inbox', 'measure'].includes(f.kind)); p.photos = p.photos.filter((x) => x.role === 'hero'); const t = buildStoryboard(p, 15).map((s) => s.type); for (const x of ['scale', 'box', 'variants', 'number', 'macro']) expect(t).not.toContain(x); expect(makeScene('scale', p)).toBeNull(); });
  it('works from one photo and a name', () => { const p = fx('karsk-pack'); p.facts = []; p.photos = [p.photos[0]!]; expect(buildStoryboard(p, 10).map((s) => s.type)).toEqual(['reveal', 'offer']); });
  it('leads with the figure that has a test condition', () => expect(headline(fx('ostrel-flask'))!.id).toBe('cold'));
  it('reads a pasted spec sheet and hands back what it cannot read', () => { const r = parseSpec('Capacity: 750 ml\n- Keeps cold: 24 hours (filled at 4 °C)\nIn the box: flask, brush\nPrice: $38\nSize: 275 x 78 mm\nLovely thing\n\nColours: Rust, Pine'); expect(r.facts.map((f) => f.kind)).toEqual(['measure', 'measure', 'inbox', 'inbox', 'price', 'dimension', 'variants']); expect(r.facts[1]).toMatchObject({ value: '24 hours', condition: 'filled at 4 °C' }); expect(r.skipped).toEqual(['Lovely thing']); });
  it.each(NAMES)('%s: shipped sample is ready and slow enough to read', (n) => { const p = fx(n); expect(checkProject(p).ready).toBe(true); expect(p.fictional).toBe(true); expect(p.scenes.filter(tooFast).map((s) => `${s.type} ${s.duration} < ${readingTime(s)}`)).toEqual([]); expect(totalDuration(p.scenes)).toBeGreaterThan(14); expect(totalDuration(p.scenes)).toBeLessThan(18); });
});
