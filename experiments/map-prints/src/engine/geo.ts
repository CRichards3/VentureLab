export const R_EARTH = 6371008.8;
const rad = Math.PI / 180;
export interface LL { lat: number; lon: number }

export function haversine(a: LL, b: LL) {
  const dp = (b.lat - a.lat) * rad, dl = (b.lon - a.lon) * rad;
  const s = Math.sin(dp / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dl / 2) ** 2;
  return 2 * R_EARTH * Math.asin(Math.min(1, Math.sqrt(s)));
}
export function initialBearing(a: LL, b: LL) {
  const y = Math.sin((b.lon - a.lon) * rad) * Math.cos(b.lat * rad);
  const x = Math.cos(a.lat * rad) * Math.sin(b.lat * rad) - Math.sin(a.lat * rad) * Math.cos(b.lat * rad) * Math.cos((b.lon - a.lon) * rad);
  return (Math.atan2(y, x) / rad + 360) % 360;
}
/** Local metres around a centre, y north. Same constants as data-pipeline/build_places.py. */
export function localFrame(c: LL) {
  const kx = 111319.49 * Math.cos(c.lat * rad), ky = 111132.95;
  return {
    fwd: (p: LL): [number, number] => [((((p.lon - c.lon + 540) % 360) + 360) % 360 - 180) * kx, (p.lat - c.lat) * ky],
    inv: (x: number, y: number): LL => ({ lon: c.lon + x / kx, lat: c.lat + y / ky }),
  };
}
export function formatLatLon(p: LL, digits = 4) {
  const f = (v: number, a: string, b: string) => `${Math.abs(v).toFixed(digits)}° ${v >= 0 ? a : b}`;
  return `${f(p.lat, 'N', 'S')}  ${f(p.lon, 'E', 'W')}`;
}
export function parseLatLon(s: string): LL | null {
  const m = s.trim().match(/^\s*([-+]?\d{1,3}(?:\.\d+)?)\s*°?\s*([NSns])?\s*[,;\s]\s*([-+]?\d{1,3}(?:\.\d+)?)\s*°?\s*([EWew])?\s*$/);
  if (!m) return null;
  let lat = parseFloat(m[1]), lon = parseFloat(m[3]);
  if (m[2] && /s/i.test(m[2])) lat = -Math.abs(lat);
  if (m[4] && /w/i.test(m[4])) lon = -Math.abs(lon);
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { lat, lon };
}
