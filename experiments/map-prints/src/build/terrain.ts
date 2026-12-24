import { localFrame, type LL } from '../engine/geo';
import { simplify } from '../engine/graph';
import type { Terrain } from '../data/terrain';
import { refId } from '../data/need';
import { combine, datasets, features, frameAt } from './place';
import { readPng } from './pngread';
import { latToY, lonToX, tilesIn, WORLD, zoomFor, type TileStore } from './tiles';

/** Elevation on an even grid of metres around a point, plus lakes and rivers. Heights below the sea are kept as they come. */
export async function buildTerrain(store: TileStore, q: LL & { radius: number; name?: string; region?: string }): Promise<Terrain> {
  const R = q.radius, F = frameAt(q), f = localFrame(q), nx = R > 6000 ? 1101 : Math.max(401, Math.round(R / 6) + 1), cell = (2 * R) / (nx - 1), b = F.box(R * 1.01, R * 1.01);
  // pixel size at zoom z: 156543·cos(lat)/2^z metres. Take the first zoom at least as fine as the grid, but not more tiles than the job needs.
  const z = Math.max(0, Math.min(14, Math.ceil(Math.log2((156543 * Math.cos((q.lat * Math.PI) / 180)) / cell)))), list = tilesIn(b, z), px = WORLD / 2 ** z / 256, src = new Set<string>(), grid = new Map<string, Float32Array>();
  await Promise.all(list.map(async t => {
    let d: Awaited<ReturnType<TileStore['dem']>> = null, up = 0; while (up < 5 && !(d = await store.dem(z - up, t.x >> up, t.y >> up))) up++; // fall back to a coarser tile where the fine one is missing
    const a = new Float32Array(65536); if (d) { d.sources.forEach(s => src.add(s)); const p = readPng(d.png), n = 256 >> up, ox = (t.x & ((1 << up) - 1)) * n, oy = (t.y & ((1 << up) - 1)) * n; for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const i = ((oy + (y >> up)) * 256 + ox + (x >> up)) * p.channels; a[y * 256 + x] = p.data[i] * 256 + p.data[i + 1] + p.data[i + 2] / 256 - 32768; } } grid.set(`${t.ux}/${t.y}`, a);
  }));
  const at = (X: number, Y: number) => { const tx = Math.floor(X / 256), ty = Math.floor(Y / 256), a = grid.get(`${tx}/${ty}`); return a ? a[(Y - ty * 256) * 256 + X - tx * 256] : 0; };
  const zz = new Float32Array(nx * nx); let min = Infinity, max = -Infinity;
  for (let j = 0; j < nx; j++) for (let i = 0; i < nx; i++) {
    const p = f.inv(-R + i * cell, R - j * cell), X = lonToX(p.lon) / px - 0.5, Y = latToY(p.lat) / px - 0.5, x = Math.floor(X), y = Math.floor(Y), u = X - x, v = Y - y; const e = (at(x, y) * (1 - u) + at(x + 1, y) * u) * (1 - v) + (at(x, y + 1) * (1 - u) + at(x + 1, y + 1) * u) * v; zz[j * nx + i] = e; if (e < min) min = e; if (e > max) max = e;
  }
  const zb = Math.min(13, zoomFor(b, 7, 13)), raw = await features(store, 'base', 'water', zb, b, F, (p, t) => (t === 3 && !['human_made', 'spring', 'physical', 'wastewater'].includes(p.subtype) && !['basin', 'wastewater', 'cape'].includes(p.class)) || (t === 2 && ['river', 'stream'].includes(p.class))); datasets(raw, src);
  const path = (r: number[]) => { const o = []; for (let i = 0; i < r.length; i += 2) o.push({ x: r[i], y: r[i + 1] }); return o; }, bx = [{ x: b.x0 - F.ox, y: F.oy - b.y1 }, { x: b.x1 - F.ox, y: F.oy - b.y1 }, { x: b.x1 - F.ox, y: F.oy - b.y0 }, { x: b.x0 - F.ox, y: F.oy - b.y0 }].map(p => ({ x: Math.round(p.x), y: Math.round(p.y) })), tol = Math.max(1, (R / F.u) / 5000), minA = (R / 220) ** 2 / (F.u * F.u);
  const water = combine('within', raw.filter(r => r.type === 3).flatMap(r => r.lines.map(path)), [bx]).filter(p => area(p[0]) > minA).map(p => p.filter((r, i) => !i || area(r) > minA * 0.3).map(r => F.toMetres(simplify(r, tol))));
  const span = (l: number[]) => { let s = 0; for (let i = 2; i < l.length; i += 2) s += Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]); return s * F.u; };
  const streams = raw.filter(r => r.type === 2 && (R < 9000 || r.p.class === 'river')).flatMap(r => r.lines).filter(l => span(l) > R / 60).map(l => [F.toMetres(simplify(l, tol))]);
  const relief = max - min; return { id: refId('terrain', q), name: q.name ?? '', region: q.region ?? '', lat: q.lat, lon: q.lon, hx: R, hy: R, nx, ny: nx, cell, base: Math.floor(min), min, max, zq: relief < 300 ? 0.1 : relief < 1500 ? 0.25 : 0.5, release: await store.release(), sources: [...src].sort(), z: zz, water, streams };
}
function area(r: number[]) { let a = 0; for (let i = 0, n = r.length; i < n; i += 2) { const j = (i + 2) % n; a += r[i] * r[j + 1] - r[j] * r[i + 1]; } return Math.abs(a / 2); }
