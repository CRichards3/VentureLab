import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { openService } from '../src/build/service';
import { NetworkError } from '../src/build/tiles';
import { readPng } from '../src/build/pngread';
import { normaliseDesign } from '../src/compositions/normalise';
import { MAX_MARKERS } from '../src/compositions/design';
import { showDesign } from '../src/compositions/presets';
import { fold, loadGazetteer, searchCities } from '../src/data/gazetteer';
import { parseRef } from '../src/data/need';
import { fulfil, jpegFacts, pdfFacts } from '../src/node/fulfil';
import { positionHelp, readPosition } from '../src/order/locate';
import { OrderError, parseBleed, parseCsv, parseDay, parseOrders, planOrder } from '../src/order/order';
import { moveTo, radiusFor, widen } from '../src/order/place';
import { loadFonts } from '../src/fonts/load';
import names from '../src/data/lake-names.json';
import { findLakes } from '../src/ui/Search';

describe('positions', () => {
  const near = (s: string, lat: number, lon: number) => { const p = readPosition(s)!; expect(p, s).toBeTruthy(); expect(p.lat, s).toBeCloseTo(lat, 3); expect(p.lon, s).toBeCloseTo(lon, 3); };
  it('decimals, degrees and minutes, either order of letters', () => { near('40.7411, -73.9897', 40.7411, -73.9897); near('40.7411 -73.9897', 40.7411, -73.9897); near('40.7411° N, 73.9897° W', 40.7411, -73.9897); near('40°44\'28"N 73°59\'23"W', 40.7411, -73.9897); near('N 43 39.93 W 71 24.51', 43.6655, -71.4085); near('33.8688 S, 151.2093 E', -33.8688, 151.2093); });
  it('links copied from Google, Apple and OpenStreetMap', () => { near('https://www.google.com/maps/place/X/@40.7,-73.9,17z/data=!3m1!4b1!4m5!3m4!1s0x0:0x0!8m2!3d40.7411!4d-73.9897', 40.7411, -73.9897); near('https://www.google.com/maps/@40.7411,-73.9897,17z', 40.7411, -73.9897); near('https://maps.apple.com/?ll=40.7411,-73.9897&q=Home', 40.7411, -73.9897); near('https://www.openstreetmap.org/#map=17/40.7411/-73.9897', 40.7411, -73.9897); near('geo:40.7411,-73.9897', 40.7411, -73.9897); });
  it('never guesses', () => { for (const s of ['', 'Paris', '91, 0', '12 Elm Street', '40.7', 'https://example.com/a', '1, 2, 3, 4']) expect(readPosition(s), s).toBeNull(); expect(positionHelp('12 Elm Street, Portland')).toMatch(/coordinates/i); expect(positionHelp('https://maps.app.goo.gl/abc')).toMatch(/link/i); });
});
describe('towns and lakes', () => {
  const top = (q: string) => { const c = searchCities(q, 1)[0]; return c ? `${c.name}, ${c.country}` : ''; };
  it('finds the one people mean', () => { expect(top('portland')).toBe('Portland, Oregon'); expect(top('portland me')).toBe('Portland, Maine'); expect(top('Portland, Maine')).toBe('Portland, Maine'); expect(top('paris')).toMatch(/Paris, France/); expect(top('sao paulo')).toMatch(/São Paulo/); expect(top('new york')).toMatch(/New York/); expect(searchCities('zzzzqq')).toEqual([]); });
  it('is well formed', () => { const g = loadGazetteer(); expect(g.length).toBeGreaterThan(25000); for (const c of g) if (!c.name || !(Math.abs(c.lat) <= 90) || !(Math.abs(c.lon) <= 180) || !c.country) throw new Error(JSON.stringify(c)); expect(fold('Łódź–Nord’s')).toBe('lodz nords'); });
  it('knows lakes by either half of the name', () => { expect(names.length).toBeGreaterThan(100); expect(findLakes('winni').map(l => l.name)).toContain('Lake Winnipesaukee'); expect(findLakes('lake tahoe')[0].region).toMatch(/California/); expect(findLakes('squam')[0].name).toBe('Squam Lake'); expect(findLakes('q9')).toEqual([]); });
});
describe('orders', () => {
  it('reads real spreadsheets', () => { expect(parseCsv('\uFEFFa,b\r\n"x, ""y""","1\n2"\r\n')).toEqual([['a', 'b'], ['x, "y"', '1\n2']]); expect(parseCsv('a;b\n1,5;2')).toEqual([['a', 'b'], ['1,5', '2']]); expect(() => parseCsv('a\n"x')).toThrow(OrderError); const r = parseOrders('Order number,Drawing,Coordinates,Title,Gift?\n7/a,ripple,"43.6,-71.3",Hi,yes\n7/a,ripple,,,\n'); expect(r.orders.map(o => o.id)).toEqual(['7-a', '7-a-2']); expect(r.orders[0]).toMatchObject({ template: 'ripple', at: '43.6,-71.3', title: 'Hi' }); expect(r.notes[0]).toContain('Gift?'); });
  it('three places from numbered columns', () => { const { orders } = parseOrders('id,template,place 1,label 1,date 1,place 2,label 2\n1,throughline,Boston,Met,2019-06-08,Chicago,Married'); expect(orders[0].places).toEqual([{ at: 'Boston', label: 'Met', date: '2019-06-08' }, { at: 'Chicago', label: 'Married' }]); const p = planOrder(orders[0]); expect(p.design.variant).toBe('two'); expect(p.design.trio[0].spot!.lat).toBeCloseTo(42.36, 1); });
  it('an id can never leave its folder', () => { for (const id of ['../../etc', '/tmp/x', '..', 'a/b\\c']) expect(parseOrders(JSON.stringify({ id, template: 'ripple' })).orders[0].id).toMatch(/^\w[\w.-]*$/); });
  it('words from the template do not leak into an order', () => { const t = { 'x-1': { ...showDesign('doorstep').design, title: 'The Alders', inscription: 'Since 1987' } }, p = planOrder({ id: '1', template: 'x', title: 'New' }, t); expect(p.design.title).toBe('New'); expect(p.design.inscription).toBe(''); expect(p.design.date).toBe(''); });
  it('says what is wrong', () => { const bad = (o: any, m: RegExp) => expect(() => planOrder({ id: '1', template: 'ripple', ...o })).toThrow(m); bad({ size: '17x23' }, /not one Hachure prints/); bad({ palette: 'beige' }, /no palette/); bad({ at: '12 Elm Street, Portland' }, /coordinates/i); bad({ template: 'nope' }, /no template/); bad({ formats: 'tiff' }, /must be png/); bad({ marker: 'skull' }, /Marker/); bad({ date: '03/04/2025' }, /two ways/); bad({ bleed: '40mm' }, /6 mm/); });
  it('bleed and dates', () => { expect(parseBleed('1/8 in')).toBeCloseTo(3.175, 3); expect(parseBleed('3mm')).toBe(3); expect(parseBleed('0.125"')).toBeCloseTo(3.175, 3); expect(parseBleed('none')).toBe(0); expect(() => parseBleed('big')).toThrow(); expect(parseDay('2024-02-29')).toBe('2024-02-29'); expect(() => parseDay('2025-02-29')).toThrow(/real date/); expect(parseDay('Summer 1987')).toBe('Summer 1987'); });
});
describe('moving a design', () => {
  const d = showDesign('homeward').design;
  it('goes to a fetched place, or a built-in one when it is close enough', () => { const a = moveTo(d, { lat: 43.66, lon: -70.25 }), r = parseRef(a.placeId)!; expect(r.kind).toBe('place'); expect(r.lat).toBe(43.66); expect(a.spot).toEqual({ lat: 43.66, lon: -70.25 }); expect(a.markers[0]).toMatchObject({ lat: 43.66, lon: -70.25, style: 'dot' }); expect(moveTo(d, { lat: 48.8554, lon: 2.345 }).placeId).toBe('paris'); });
  it('asks for more ground when the sheet shows past the edge', () => { const a = moveTo(d, { lat: 43.66, lon: -70.25 }), wide = widen({ ...a, view: { cx: 0, cy: 0, span: 20000 } }, true); expect(parseRef(wide.placeId)!.radius).toBeGreaterThan(parseRef(a.placeId)!.radius); expect(widen(a, true)).toBe(a); expect(widen({ ...a, view: { cx: 9e4, cy: 0, span: 4000 } }, false).placeId).toBe(a.placeId); expect(radiusFor({ comp: 'fineline', size: '24x36', shape: 'portrait' }, 8000)).toBeGreaterThan(radiusFor({ comp: 'fineline', size: '20x20', shape: 'square' }, 8000)); });
  it('old and broken designs are repaired', () => { const n = normaliseDesign({ comp: 'blockwork', marker: true, spot: { lat: 41.39, lon: 2.16 } } as any); expect(n.markers).toHaveLength(1); expect(normaliseDesign({ comp: 'ripple', palette: 'gone', type: 'gone', size: 'huge', markers: Array(9).fill({ lat: 1, lon: 1, style: 'dot', label: 'x' }) } as any).markers.length).toBeLessThanOrEqual(MAX_MARKERS); expect(() => normaliseDesign({ comp: 'ripple', title: 5, trio: null, hide: null } as any)).not.toThrow(); });
});
describe('print files', () => {
  let dir = ''; beforeAll(async () => { loadFonts(); dir = await mkdtemp(join(tmpdir(), 'hachure-')); }); afterAll(() => rm(dir, { recursive: true, force: true }));
  it('every format is the size it claims, read back from disk', async () => {
    const s = openService(join(dir, 'cache'), { offline: true }), m = await fulfil(planOrder({ id: 'a1', template: 'doorstep', title: 'Home', size: '8x10', bleed: '1/8in', marks: true, formats: ['png', 'jpg', 'pdf', 'svg'] }), s, join(dir, 'a1'), { preview: 700, keepData: true }), f = Object.fromEntries(m.files.map(x => [x.format, x])); expect(m.problems).toEqual([]); expect(m.ok).toBe(true);
    expect([f.png.widthPx, f.png.heightPx, f.png.dpi]).toEqual([2475, 3075, 300]); expect([f.jpg.widthPx, f.jpg.heightPx, f.jpg.dpi]).toEqual([2475, 3075, 300]); expect(f.pdf.trimMm).toEqual([203.2, 254]); expect(f.pdf.pageMm).toEqual([225.55, 276.35]); expect(f.svg.note).toMatch(/licence advice/); expect(m.licence).toMatch(/own production/);
    const png = readPng(new Uint8Array(await readFile(join(dir, 'a1', f.png.path)))); expect(png.phys).toEqual({ x: 11811, y: 11811, unit: 1 }); expect(png.data.length).toBe(2475 * 3075 * png.channels); const pdf = pdfFacts(await readFile(join(dir, 'a1', f.pdf.path))); expect(pdf.bleed[0]).toBeCloseTo(203.2 + 6.35, 2); expect(jpegFacts(await readFile(join(dir, 'a1', m.preview!))).height).toBe(700);
    const again = parseOrders(await readFile(join(dir, 'a1', 'order.json'), 'utf8')).orders[0], m2 = await fulfil(planOrder(again), s, join(dir, 'a2')); expect((await readFile(join(dir, 'a2', m2.files.find(x => x.format === 'pdf')!.path))).equals(await readFile(join(dir, 'a1', f.pdf.path)))).toBe(true);
  });
  it('a customer’s own route is drawn and credited as theirs', async () => { await writeFile(join(dir, 'walk.gpx'), (await readFile(new URL('../samples/made-up-marathon.gpx', import.meta.url), 'utf8')).replace(/Hachure sample generator/g, 'Watch')); const m = await fulfil(planOrder({ id: 'r', template: 'curtain', title: 'Mine', size: '8x10', route: 'walk.gpx', formats: 'pdf' }), openService(join(dir, 'cache'), { offline: true }), join(dir, 'r'), { orderDir: dir }); expect(m.credits.join()).toContain('your own GPX'); expect((await stat(join(dir, 'r', m.files[0].path))).size).toBeGreaterThan(10000); });
  it('offline with nothing saved, it explains itself', async () => { const s = openService(join(dir, 'none'), { offline: true }); await expect(s.fetch({ kind: 'place', lat: 10, lon: 10, radius: 2000 })).rejects.toThrow(NetworkError); });
});
