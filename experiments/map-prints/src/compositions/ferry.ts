import { loadTerrain } from '../data/terrain';
import { localFrame } from '../engine/geo';
import { shoreField, type Lattice } from '../engine/field';
import { best, contrast, mix, readable } from '../engine/color';
import { terrainCredit } from '../engine/credits';
import type { Design } from './design';
import { clampView, fill, flat, fmtDate, Kit, Path, polygons, stroke, type Box } from './kit';
import { bands, blur, pageGrid } from './terrainkit';

/** Shortest way by water between two points, kept off the shore; page mm. Null when they are not joined by water. */
export function byWater(f: Lattice, a: [number, number], b: [number, number]): [number, number][] | null {
  const { nx, ny, cell } = f, id = (q: [number, number]) => { let best = -1, bd = Infinity; const ci = Math.round((q[0] - f.x0) / cell), cj = Math.round((q[1] - f.y0) / cell), r = 14; for (let j = Math.max(0, cj - r); j <= Math.min(ny - 1, cj + r); j++) for (let i = Math.max(0, ci - r); i <= Math.min(nx - 1, ci + r); i++) if (f.z[j * nx + i] > 0) { const d = (i - ci) ** 2 + (j - cj) ** 2; if (d < bd) { bd = d; best = j * nx + i; } } return best; }, s = id(a), e = id(b); if (s < 0 || e < 0) return null;
  const dist = new Float64Array(nx * ny).fill(Infinity), from = new Int32Array(nx * ny).fill(-1), heap: [number, number][] = [[0, s]]; dist[s] = 0; const up = (x: [number, number]) => { let i = heap.length; heap.push(x); while (i) { const u = (i - 1) >> 1; if (heap[u][0] <= x[0]) break; heap[i] = heap[u]; i = u; } heap[i] = x; }, pop = () => { const t = heap[0], l = heap.pop()!; if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= l[0]) break; heap[i] = heap[c]; i = c; } heap[i] = l; } return t; };
  while (heap.length) { const [c, v] = pop(); if (v === e) break; if (c > dist[v]) continue; const i = v % nx, j = (v / nx) | 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const x = i + di, y = j + dj; if (x < 0 || y < 0 || x >= nx || y >= ny) continue; const u = y * nx + x; if (f.z[u] <= 0) continue; const w = c + Math.hypot(di, dj) * (1 + 5 / (0.6 + f.z[u] / cell)); if (w < dist[u]) { dist[u] = w; from[u] = v; up([w, u]); } } }
  if (from[e] < 0) return null; let pts: [number, number][] = []; for (let v = e; v >= 0; v = from[v]) pts.push([f.x0 + (v % nx) * cell, f.y0 + ((v / nx) | 0) * cell]); pts.reverse(); for (let r = 0; r < 30; r++) pts = pts.map((q, i) => (i && i < pts.length - 1 ? [(pts[i - 1][0] + 2 * q[0] + pts[i + 1][0]) / 4, (pts[i - 1][1] + 2 * q[1] + pts[i + 1][1]) / 4] : q)); return [a, ...pts.slice(1, -1), b];
}
/** Lake and mountains as a three-ink poster: the hills are only their shaded sides, the water one bold shape, and the boat's way dotted across it. */
export function ferry(d: Design) {
  const k = new Kit(d), { W, H, S, p, m } = k, t = loadTerrain(d.terrainId), tall = H > W * 1.15, paper = p.night.haze, sky = H * (tall ? 0.24 : 0.27); k.background = paper; const cy = tall ? H * 0.54 : H * 0.53, F = flat(clampView(d.tview, t, W, H, cy / H), S, W / 2, cy), page: Box = { x0: -6, y0: -6, x1: W + 6, y1: H + 6 }, world = F.world(page), cell = Math.max(0.6 * k.k, 0.5);
  const g = blur(pageGrid(t, F, page, cell), 3), { nx, ny } = g, sh = new Float64Array(nx * ny), mpm = 1 / F.s, lakes = t.water.filter(w => w.length && w[0].length > 40), shape = polygons(lakes.length ? lakes : t.water, F.f, world), fld = shoreField(shape, page, Math.max(0.5 * k.k, 0.42)), footY = H - S * 0.12;
  // how far each slope turns from the light, thinning out towards the sky and the foot so the picture has no hard end
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = g.z[j * nx + Math.max(0, i - 1)], b = g.z[j * nx + Math.min(nx - 1, i + 1)], c = g.z[Math.max(0, j - 1) * nx + i], e = g.z[Math.min(ny - 1, j + 1) * nx + i], gx = (b - a) / (2 * cell * mpm), gy = (e - c) / (2 * cell * mpm), y = g.y0 + j * cell; sh[j * nx + i] = -(gx * 0.78 + gy * 0.62) - Math.max(0, (sky + S * 0.12 - y) / (S * 0.12)) * 0.75 - Math.max(0, (y - footY + S * 0.06) / (S * 0.09)) * 0.75; }
  const S2 = blur({ ...g, z: sh }, 2), lit = blur({ ...g, z: sh.map((v, i) => { const y = g.y0 + ((i / nx) | 0) * cell, off = Math.max(0, (sky + S * 0.12 - y) / (S * 0.12)) * 0.75 + Math.max(0, (y - footY + S * 0.06) / (S * 0.09)) * 0.75; return -(v + off) - off; }) }, 2), warm = p.night.sky, [a1] = bands(S2, [0.16], 10), [a2] = bands(S2, [0.42], 10), [l1] = bands(lit, [0.34], 10);
  k.push(fill(l1, mix(paper, p.paper, 0.75), { evenodd: true }), fill(a1, mix(paper, warm, 0.62), { evenodd: true }), fill(a2, mix(warm, p.accent, 0.22), { evenodd: true }));
  const [halo] = bands(blur(fld, 1), [-k.lw(1.3)], 8); k.push(fill(halo, paper, { evenodd: true }), fill(shape, p.lake, { evenodd: true }));
  const foam = readable(p.lake, p.paper), at = (q: { lat: number; lon: number }) => F.f(...localFrame(t).fwd(q)), stops = d.markers.map(at), big = shoreField(shape, page, Math.max(1.1 * k.k, 0.9)); for (let i = 1; i < stops.length; i++) { const w = byWater(big, stops[i - 1], stops[i]); if (!w) continue; const q = new Path(); w.forEach((v, j) => (j ? q.lineTo(...v) : q.moveTo(...v))); k.push(stroke(q, foam, k.lw(1.15), { dash: [k.lw(0.02), k.lw(2.5)] })); }
  k.markers(at, { halo: p.paper, ink: p.ink, accent: p.accent, core: p.accent, scale: 0.82, labelInk: p.ink });
  const ink = contrast(p.lake, paper) > 4.5 ? p.lake : best(paper, p.ink), em = k.bs(4.6); k.titleBlock(d.title, ink, m, m * 1.15, W - 2 * m, sky - m * 1.1, { max: S * 0.26, maxLines: tall ? 3 : 2 });
  k.push(fill(new Path().rect(-8, footY, W + 16, H - footY + 8), p.lake)); const src = [terrainCredit(t.sources), 'osm'], fy = H - m * 0.7, ch = k.creditHeight(src); k.credit(src, foam, m, fy); k.body(k.words(d.subtitle, d.inscription, fmtDate(d.date)), foam, m, fy - ch - em * 0.5, 4.6, { width: W * 0.62 - m }); k.body(k.coords(d.spot), foam, W - m, fy - ch - em * 0.5, 4.2, { align: 'right', font: k.t.figures, width: W * 0.3 });
  return k.scene('Late ferry', { view: F.view, origin: t, metresPerMm: mpm, sourceToleranceM: t.cell });
}
