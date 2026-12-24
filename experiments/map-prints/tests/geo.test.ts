import { describe, expect, it } from 'vitest';
import { haversine, initialBearing, localFrame, parseLatLon, formatLatLon } from '../src/engine/geo';
import { flat, clampView } from '../src/compositions/kit';
import { legRotation } from '../src/compositions/oneline';
import { geoRotation } from 'd3-geo';
import { moonAge, moonLit, moonName } from '../src/engine/moon';
const paris = { lat: 48.8566, lon: 2.3522 }, london = { lat: 51.5074, lon: -0.1278 };
describe('sphere', () => {
  it('Paris to London is about 344 km', () => expect(haversine(paris, london) / 1000).toBeCloseTo(343.6, 0));
  it('antipodes and zero distance', () => { expect(haversine({ lat: 0, lon: 0 }, { lat: 0, lon: 180 }) / 1000).toBeCloseTo(20015, 0); expect(haversine(paris, paris)).toBe(0); });
  it('bearings', () => { expect(initialBearing({ lat: 0, lon: 0 }, { lat: 0, lon: 10 })).toBeCloseTo(90); expect(initialBearing({ lat: 0, lon: 0 }, { lat: -5, lon: 0 })).toBeCloseTo(180); });
});
describe('local projection', () => {
  it('round-trips and agrees with the great circle within 0.3 % across a city', () => {
    const c = { lat: 37.768, lon: -122.44 }, f = localFrame(c), p = { lat: 37.8, lon: -122.5 }, [x, y] = f.fwd(p), q = f.inv(x, y);
    expect(q.lat).toBeCloseTo(p.lat, 9); expect(q.lon).toBeCloseTo(p.lon, 9); expect(Math.hypot(x, y) / haversine(c, p)).toBeCloseTo(1, 2); expect(x).toBeLessThan(0); expect(y).toBeGreaterThan(0);
  });
  it('survives the date line', () => { const [x] = localFrame({ lat: 0, lon: 179.9 }).fwd({ lat: 0, lon: -179.9 }); expect(x).toBeCloseTo(0.2 * 111319.49, 0); });
  it('flat map: centre lands where asked, north is up, inverse undoes it', () => { const F = flat({ cx: 100, cy: 200, span: 3000 }, 300, 150, 120); expect(F.f(100, 200)).toEqual([150, 120]); expect(F.f(100, 300)[1]).toBeLessThan(120); const [x, y] = F.inv(...F.f(430, -77)); expect(x).toBeCloseTo(430); expect(y).toBeCloseTo(-77); });
  it('clamped views never show ground outside the data, bleed included', () => {
    for (const py of [0.36, 0.42, 0.5]) for (const [W, H] of [[203.2, 254], [297, 420], [609.6, 914.4]]) { const d = { hx: 3600, hy: 4600 }, v = clampView({ cx: 99999, cy: -99999, span: 50000 }, d, W, H, py), F = flat(v, W, W / 2, H * py); const [x0, y1] = F.inv(-6, -6), [x1, y0] = F.inv(W + 6, H + 6); expect(x0).toBeGreaterThanOrEqual(-d.hx); expect(x1).toBeLessThanOrEqual(d.hx); expect(y0).toBeGreaterThanOrEqual(-d.hy); expect(y1).toBeLessThanOrEqual(d.hy); }
  });
  it.each([[[38.7, -9.1], [35.7, 139.7]], [[0, 0], [40, 10]], [[48, 2], [-33, -70]], [[35, 139], [37, -122]], [[10, 20], [10, 5]]])('strip map lays both stops %j to %j on the axis', (A, B) => { const r = geoRotation(legRotation({ lat: A[0], lon: A[1] }, { lat: B[0], lon: B[1] })), p = r([A[1], A[0]]), q = r([B[1], B[0]]); expect(p[1]).toBeCloseTo(0, 5); expect(q[1]).toBeCloseTo(0, 5); expect(q[0]).toBeGreaterThan(0); expect(q[0]).toBeCloseTo(-p[0], 5); });
});
describe('coordinates and moon', () => {
  it('reads common ways of writing a position', () => { expect(parseLatLon('48.8554, 2.3450')).toEqual({ lat: 48.8554, lon: 2.345 }); expect(parseLatLon('33.86 S 151.2 E')).toEqual({ lat: -33.86, lon: 151.2 }); expect(parseLatLon('95, 2')).toBeNull(); expect(parseLatLon('hello')).toBeNull(); expect(formatLatLon({ lat: -1.5, lon: -2 }, 1)).toBe('1.5° S  2.0° W'); });
  it('known moons', () => { expect(moonName(moonAge('2024-04-08')!)).toBe('new moon'); expect(moonName(moonAge('2022-10-09')!)).toBe('full moon'); expect(moonLit(moonAge('2022-10-09')!)).toBeGreaterThan(0.95); expect(moonAge('soon')).toBeNull(); });
});
