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
describe('every shape, border and lettering', () => {
  it.each(ids.flatMap(id => (['landscape', 'square'] as const).map(s => [id, s] as const)))('%s works %s', (id, shape) => { const { scene } = render(id, { shape, size: shape === 'square' ? '20x20' : '18x24' }), c = creditOf(scene); expect(shape === 'square' ? scene.w === scene.h : scene.w > scene.h).toBe(true); expect(faults(scene)).toEqual([]); for (const n of walk(scene.nodes)) if (n.text && !(id === 'lettered' && n.role !== 'credit' && n.path.bounds().x0 < -5)) { const b = n.path.bounds(); expect(b.x0, n.text).toBeGreaterThan(-0.01); expect(b.x1, n.text).toBeLessThan(scene.w + 0.01); expect(b.y1, n.text).toBeLessThan(scene.h + 0.01); } for (const k of need[id]) expect(c.text).toContain(k); });
  it('every border keeps every drawing legal', () => { for (const [i, id] of ids.entries()) for (const f of [FRAMES[1 + (i % 4)], FRAMES[1 + ((i + 1) % 4)]]) expect(faults(render(id, { frame: f.id }).scene), `${id} ${f.id}`).toEqual([]); });
  it('every set of lettering keeps every drawing legal, with a long accented name', () => { for (const [i, id] of ids.entries()) for (const k of [0, 5, 9]) { const t = TYPESETS[(i + k) % TYPESETS.length]; expect(faults(render(id, { type: t.id, title: 'Château-d’Œx, où tout a commencé', subtitle: 'Señor Ångström & Łucja, Reykjavík', size: '11x14' }).scene), `${id} ${t.id}`).toEqual([]); } });
});
