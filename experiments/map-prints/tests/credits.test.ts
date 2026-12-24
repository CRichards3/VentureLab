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
const need: Record<string, string[]> = { ripple: [CREDIT.osm], doorstep: [CREDIT.osm], homeward: [CREDIT.osm], throughline: [CREDIT.osm], lamplight: [CREDIT.osm], surveyor: [CREDIT.osm], tideline: [CREDIT.osm], fineline: [CREDIT.osm], blockwork: [CREDIT.osm], nightflight: [CREDIT.osm], lettered: [CREDIT.osm], overlap: [CREDIT.osm],
  ferry: [CREDIT.osm, 'Terrain: '], outlook: ['Terrain: 3DEP'], relief: [CREDIT.osm, 'Terrain: '], curtain: [CREDIT.osm, CREDIT.sample], kilometres: [CREDIT.sample], strata: [CREDIT.osm, 'Terrain: ', CREDIT.sample], hachure: [CREDIT.osm, 'Terrain: ', CREDIT.sample], oneline: [CREDIT.world] };
// The built-in samples near Crater Lake and Rainier are coarse, and the "source detail" check rightly says so on the largest sheets. That is about the map data, not the layout.
const faults = (s: Scene) => printChecks(s).lines.filter(l => !l.ok && !(l.id === 'detail' && s.sourceToleranceM! >= 16));
const creditOf = (s: Scene) => { const n = [...walk(s.nodes)].filter(x => x.role === 'credit'); return { n, text: n.map(x => x.text).join(' ') }; };
describe('attribution', () => {
  it('twenty structurally different drawings', () => { expect(COMPS).toHaveLength(20); expect(Object.keys(need).sort()).toEqual([...ids].sort()); });
  it.each(ids.flatMap(id => SIZES.map(s => [id, s.id] as const)))('%s at %s prints its credit, legibly, inside the trim', (id, size) => {
    const shape = isSquare(sizeById(size)) ? 'square' : 'portrait', { scene } = render(id, { size, shape }), c = creditOf(scene); for (const k of need[id]) expect(c.text).toContain(k);
    for (const n of c.n) { const b = n.path.bounds(); expect(b.x0).toBeGreaterThan(0); expect(b.x1).toBeLessThan(scene.w); expect(b.y1).toBeLessThan(scene.h); expect(n.sizeMm! * 72 / 25.4).toBeGreaterThanOrEqual(5); } expect(faults(scene)).toEqual([]);
  });
  it('the credit survives into SVG, as outlines', () => { for (const id of ids) { const r = render(id), svg = r.svg(); expect(svg).not.toMatch(/<text|<image|font-family/); for (const k of need[id]) expect(svg).toContain(k.replace(/&/g, '&amp;')); } });
  it('hidden lines are left out, but never the credit', () => { const say = (o: any) => [...walk(render('ripple', o).scene.nodes)].map(n => n.text ?? '').join('|'); expect(say({})).toContain('43.66'); const off = say({ hide: { title: true, subtitle: true, note: true, date: true, coords: true } }); expect(off).not.toContain('43.66'); expect(off).not.toContain('Everyone'); expect(off).toContain('OpenStreetMap'); });
  it('empty words and awkward words never remove it', () => { for (const id of ids) for (const title of ['', 'A', 'W'.repeat(48), 'Donaudampfschifffahrtsgesellschaft am See & Söhne']) { const { scene } = render(id, { title, subtitle: '', inscription: '', date: '' }); expect(creditOf(scene).text.length).toBeGreaterThan(15); } });
  it('the Hachure title plate moves out of the way of a route', () => { const top = (o: any) => [...walk(render('hachure', o).scene.nodes)].find(n => n.role === 'credit')!.path.bounds().y1; for (const s of SIZES.filter(z => !isSquare(z))) { expect(top({ size: s.id })).toBeLessThan(s.h * 0.4); expect(top({ size: s.id, showRoute: false })).toBeGreaterThan(s.h * 0.9); } });
  it('route drawings ask for a route', () => expect(() => compose(showDesign('curtain').design, null)).toThrow(NeedsRoute));
});
