import { inflateSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';
import { cropMarks } from '../src/engine/marks';
import { isSquare, mmToPx, pageBoxes, parseSize, planPng, sheet, SIZES, sizeById } from '../src/engine/units';
import { chunk, crc32, filterRows, physChunk } from '../src/engine/png';
import { printChecks } from '../src/engine/checks';
import { CREDIT } from '../src/engine/credits';
import { loadFonts } from '../src/fonts/load';
import { missingGlyphs, outline } from '../src/engine/text';
import { TYPESETS } from '../src/engine/types';
import { PALETTES } from '../src/engine/palettes';
import { COMPS, compose, NeedsRoute } from '../src/compositions';
import { stackName } from '../src/compositions/lettered';
import { showDesign } from '../src/compositions/presets';
import { FRAMES } from '../src/compositions/framed';
import { walk, type Scene } from '../src/engine/scene';
import { ids, render } from '../src/node-render';
beforeAll(() => loadFonts());
describe('paper arithmetic', () => {
  it('pixels at 300 dpi', () => { const px = (id: string) => { const s = sizeById(id); return [mmToPx(s.w, 300), mmToPx(s.h, 300)]; }; expect(px('8x10')).toEqual([2400, 3000]); expect(px('A4')).toEqual([2480, 3508]); expect(px('A3')).toEqual([3508, 4961]); expect(px('24x36')).toEqual([7200, 10800]); });
  it('sheets turn, and squares stay square', () => { const a = sheet('18x24', 'landscape'), b = sheet('18x24'); expect(a.w).toBeCloseTo(609.6, 6); expect(a.h).toBeCloseTo(457.2, 6); expect(b).toEqual({ w: a.h, h: a.w }); for (const z of SIZES.filter(isSquare)) expect(sheet(z.id, 'square').w).toBe(sheet(z.id, 'square').h); });
  it('reads sizes the way people write them', () => { expect(parseSize('24x18')).toEqual({ size: '18x24', shape: 'landscape' }); expect(parseSize('18 × 24 in')).toMatchObject({ size: '18x24' }); expect(parseSize('A3')).toMatchObject({ size: 'A3' }); expect(parseSize('20x20')).toMatchObject({ shape: 'square' }); expect(parseSize('17x23')).toBeNull(); });
  it('bleed and marks', () => { expect(pageBoxes(100, 200, 0, false)).toMatchObject({ media: { w: 100, h: 200 }, offset: 0 }); expect(pageBoxes(100, 200, 3, false).media).toEqual({ w: 106, h: 206 }); expect(pageBoxes(100, 200, 3, true)).toMatchObject({ offset: 11, media: { w: 122, h: 222 } }); expect(() => pageBoxes(1, 1, -1, false)).toThrow(); expect(() => pageBoxes(1, 1, 9, false)).toThrow(); });
  it('crop marks stay outside the bleed and inside the sheet', () => { const b = cropMarks(100, 200, 3).bounds(); expect(b).toEqual({ x0: -10, y0: -10, x1: 110, y1: 210 }); const p = cropMarks(100, 200, 3); for (let i = 0; i < p.xy.length; i += 2) { const [x, y] = [p.xy[i], p.xy[i + 1]]; expect(x < -3 || x > 103 || y < -3 || y > 203).toBe(true); } });
  it('memory guard: strips bound the canvas, impossible jobs are refused', () => { const p = planPng(609.6, 914.4, 300); expect(p.ok).toBe(true); expect(p.stripRows * p.width * 4).toBeLessThanOrEqual(32 * 1048576); expect(p.strips * p.stripRows).toBeGreaterThanOrEqual(p.height); expect(planPng(609.6, 914.4, 720).ok).toBe(false); });
  it('png chunks', () => { expect(crc32(new TextEncoder().encode('IEND'))).toBe(0xae426082); const [len, , data] = physChunk(300); expect(len[3]).toBe(9); expect(new DataView(data.buffer).getUint32(0)).toBe(11811); expect(chunk('IEND', new Uint8Array())).toHaveLength(4); });
  it('up filter is reversible across strips', () => { const rgba = Uint8Array.from({ length: 2 * 4 * 4 }, (_, i) => (i * 37) % 256), prev = new Uint8Array(6), out = [filterRows(rgba.subarray(0, 16), 2, 2, prev), filterRows(rgba.subarray(16), 2, 2, prev)].flatMap(a => [...a]); const cur = new Uint8Array(6); for (let y = 0; y < 4; y++) { expect(out[y * 7]).toBe(2); for (let x = 0; x < 6; x++) { cur[x] += out[y * 7 + 1 + x]; expect(cur[x]).toBe(rgba[y * 8 + ((x / 3) | 0) * 4 + (x % 3)]); } } });
});
describe('text', () => {
  it('extended Latin works in every typeface, other scripts are reported', () => { for (const t of TYPESETS) for (const f of [t.display, t.body, t.strong, t.figures]) { expect(missingGlyphs(f, 'Zoë Søren Łódź Şile Hawaiʻi é–×°&©1234')).toEqual([]); expect(missingGlyphs(f, '東a')).toEqual(['東']); } });
  it('alignment', () => { const o = outline('Hill', { font: 'league', size: 10, x: 50, y: 0, align: 'right' }); expect(o.path.bounds().x1).toBeLessThanOrEqual(50.01); expect(o.width).toBeGreaterThan(5); });
  it('stacked names keep every letter in order and fit', () => { for (const n of ['Savannah', 'Rye', 'San Francisco', 'Llanfairpwllgwyngyllgogerychwyrndrobwll']) { const w = 280, h = 360, r = stackName(n, w, h, 6, s => Math.max(1, s.trim().length) * 0.4, 0.7); expect(r.map(x => x.s).join('').replace(/ /g, '')).toBe(n.replace(/ /g, '')); expect(r.reduce((a, x) => a + x.em * 0.7, 0) + 6 * (r.length - 1)).toBeLessThanOrEqual(h * 1.01); } });
});
describe('pdf', () => {
  it.each(SIZES.map(s => s.id))('%s page is exact and the stream inflates', id => { const s = sizeById(id), b = Buffer.from(render('oneline', { size: id, shape: isSquare(s) ? 'square' : 'portrait' }).pdf()), t = b.toString('latin1'); const m = t.match(/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/)!; expect(+m[1]).toBeCloseTo((s.w * 72) / 25.4, 2); expect(+m[2]).toBeCloseTo((s.h * 72) / 25.4, 2); const i = t.indexOf('stream\n') + 7, n = +t.match(/Length (\d+)/)![1]; expect(inflateSync(b.subarray(i, i + n)).toString('latin1')).not.toMatch(/NaN|Infinity|undefined/); const x = +t.match(/startxref\n(\d+)/)![1]; expect(t.slice(x, x + 4)).toBe('xref'); });
  it('palettes are complete', () => { for (const p of PALETTES) { expect(p.ramp).toHaveLength(6); expect(p.tiles).toHaveLength(6); for (const c of [...p.ramp, ...p.tiles, ...p.trio, p.paper, p.ink]) expect(c).toMatch(/^#[0-9a-f]{6}$/i); } expect(PALETTES.length).toBeGreaterThanOrEqual(14); expect(TYPESETS.length).toBeGreaterThanOrEqual(8); });
});
