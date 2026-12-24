/** One small binary format for places, buildings and terrain: a JSON head, then delta-coded whole numbers, deflated. */
import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate';
import { Reader, readLayer, type Feature } from './bin';
import type { Buildings } from './buildings';
import type { Place } from './places';
import type { Terrain } from './terrain';
import type { Lake } from './lakes';

export class Writer {
  b = new Uint8Array(1 << 16); n = 0;
  byte(v: number) { if (this.n === this.b.length) { const q = new Uint8Array(this.b.length * 2); q.set(this.b); this.b = q; } this.b[this.n++] = v; }
  u(v: number) { while (v > 127) { this.byte((v % 128) | 128); v = Math.floor(v / 128); } this.byte(v); }
  z(v: number) { this.u(v < 0 ? -v * 2 - 1 : v * 2); }
  bytes() { return this.b.subarray(0, this.n); }
}
/** features → whole multiples of q metres; matches readLayer in bin.ts */
export function writeLayer(w: Writer, fs: Feature[], q: number, attr?: number[]) {
  w.u(fs.length); let px = 0, py = 0; fs.forEach((f, i) => { w.u(f.length); if (attr) w.byte(attr[i]); for (const r of f) { w.u(r.length / 2); for (let j = 0; j < r.length; j += 2) { const x = Math.round(r[j] / q), y = Math.round(r[j + 1] / q); w.z(x - px); w.z(y - py); px = x; py = y; } } });
}
/** neighbours next to each other, so the differences stay small */
function near(fs: Feature[], cell: number) { const k = (f: Feature) => { const x = Math.floor(f[0][0] / cell), y = Math.floor(f[0][1] / cell); return y * 1e5 + (y & 1 ? -x : x); }; return fs.map((f, i) => [k(f), i] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(a => a[1]); }
const pack = (kind: string, head: object, w: Writer) => { const h = strToU8(JSON.stringify({ kind, v: 1, ...head })), z = deflateSync(w.bytes(), { level: 9 }), o = new Uint8Array(8 + h.length + z.length); o.set([72, 67, 72, 49]); new DataView(o.buffer).setUint32(4, h.length); o.set(h, 8); o.set(z, 8 + h.length); return o; };
function unpack(b: Uint8Array, kind: string) { if (b[0] !== 72 || b[1] !== 67 || b[2] !== 72 || b[3] !== 49) throw new Error('That is not Hachure map data.'); const n = new DataView(b.buffer, b.byteOffset).getUint32(4), h = JSON.parse(strFromU8(b.subarray(8, 8 + n))); if (h.kind !== kind) throw new Error(`Expected ${kind} data, got ${h.kind}.`); return { h, r: new Reader(inflateSync(b.subarray(8 + n))) }; }

export function encodePlace(p: Place): Uint8Array {
  const q = Math.max(0.25, p.hx / 40000), w = new Writer(), put = (fs: Feature[], a?: number[]) => { const o = near(fs, p.hx / 24); writeLayer(w, o.map(i => fs[i]), q, a && o.map(i => a[i])); };
  p.streets.forEach(s => put(s)); p.ring_.forEach(s => writeLayer(w, s, 4)); put(p.water); writeLayer(w, p.waterRing, 4); put(p.parks); put(p.blocks, p.bearing); put(p.rail ?? []); put(p.creeks ?? []);
  const { id, name, region, lat, lon, hx, hy, ring, spot, spotName, tolerance, release, sources } = p; return pack('place', { q, id, name, region, lat, lon, hx, hy, ring, spot, spotName, tolerance, release, sources }, w);
}
export function decodePlace(b: Uint8Array): Place {
  const { h, r } = unpack(b, 'place'), get = (q = h.q) => readLayer(r, q).features; const streets = [0, 1, 2, 3, 4, 5].map(() => get()), ring_ = [0, 1, 2, 3].map(() => get(4)), water = get(), waterRing = get(4), parks = get(), k = readLayer(r, h.q, true); const { kind, v, q, ...m } = h; void kind; void v; void q;
  return { ...m, streets, ring_, water, waterRing, parks, blocks: k.features, bearing: k.attr, rail: get(), creeks: get() };
}
export function encodeBuildings(b: Buildings, q = 0.25): Uint8Array { const w = new Writer(), o = near(b.shapes, b.radius / 16); writeLayer(w, o.map(i => b.shapes[i]), q); for (const i of o) w.u(Math.round(b.heights[i])); const { id, lat, lon, radius, sources, release } = b; return pack('buildings', { q, id, lat, lon, radius, sources, release }, w); }
export function decodeBuildings(b: Uint8Array): Buildings { const { h, r } = unpack(b, 'buildings'), shapes = readLayer(r, h.q).features, heights = shapes.map(() => r.u()); const { id, lat, lon, radius, sources, release } = h; return { id, lat, lon, radius, sources, release, shapes, heights }; }

export function encodeTerrain(t: Terrain): Uint8Array {
  const w = new Writer(), q = t.zq ?? 1, { nx, ny } = t, v = new Int32Array(nx * ny); for (let i = 0; i < v.length; i++) v[i] = Math.round((t.z[i] - t.base) / q);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const i = y * nx + x, l = x ? v[i - 1] : 0, u = y ? v[i - nx] : 0, d = x && y ? v[i - nx - 1] : 0; w.z(v[i] - l - u + d); }
  const g = Math.max(1, t.hx / 20000); writeLayer(w, t.water, g); writeLayer(w, t.streams, g); const { id, name, region, lat, lon, hx, hy, cell, base, min, max, sources, release } = t; return pack('terrain', { q: g, zq: q, id, name, region, lat, lon, hx, hy, nx, ny, cell, base, min, max, sources, release }, w);
}
export function decodeTerrain(b: Uint8Array): Terrain {
  const { h, r } = unpack(b, 'terrain'), { nx, ny } = h, z = new Float32Array(nx * ny), v = new Int32Array(nx * ny); for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const i = y * nx + x; v[i] = r.z() + (x ? v[i - 1] : 0) + (y ? v[i - nx] : 0) - (x && y ? v[i - nx - 1] : 0); } for (let i = 0; i < z.length; i++) z[i] = v[i] * h.zq + h.base;
  const { kind, v: ver, q, ...m } = h; void kind; void ver; return { ...m, z, water: readLayer(r, q).features, streams: readLayer(r, q).features };
}

export function encodeLake(l: Lake): Uint8Array {
  const q = Math.max(0.5, l.hx / 60000), g = Math.max(1, l.reach / 12000), w = new Writer(); writeLayer(w, [l.shape], q); writeLayer(w, l.others, g); l.roads.forEach(r => { const o = near(r, l.reach / 12); writeLayer(w, o.map(i => r[i]), g); });
  const { id, name, lat, lon, hx, hy, reach, area, shore, islands, sources, release } = l; return pack('lake', { q, g, id, name, lat, lon, hx, hy, reach, area, shore, islands, sources, release }, w);
}
export function decodeLake(b: Uint8Array): Lake { const { h, r } = unpack(b, 'lake'), shape = readLayer(r, h.q).features[0], others = readLayer(r, h.g).features, roads = [0, 1, 2, 3, 4, 5].map(() => readLayer(r, h.g).features); const { kind, v, q, g, ...m } = h; void kind; void v; void q; void g; return { ...m, shape, others, roads }; }
