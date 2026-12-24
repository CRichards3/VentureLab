import { loadTerrain } from '../data/terrain';
import { localFrame } from '../engine/geo';
import { shoreField, type Lattice } from '../engine/field';
import { ringArea } from '../engine/graph';
import { contrast, mix, readable } from '../engine/color';
import { terrainCredit } from '../engine/credits';
import type { Design } from './design';
import { clampView, fill, flat, fmtDate, group, Kit, Path, polygons, stroke, type Box } from './kit';
import { bands, blur, pageGrid, rounded } from './terrainkit';

/** Shortest way by water between two points, kept off the shore; page mm. Null when they are not joined by water. */
export function byWater(f: Lattice, a: [number, number], b: [number, number]): [number, number][] | null {
  const { nx, ny, cell } = f, id = (q: [number, number]) => { let best = -1, bd = Infinity; const ci = Math.round((q[0] - f.x0) / cell), cj = Math.round((q[1] - f.y0) / cell), r = 14; for (let j = Math.max(0, cj - r); j <= Math.min(ny - 1, cj + r); j++) for (let i = Math.max(0, ci - r); i <= Math.min(nx - 1, ci + r); i++) if (f.z[j * nx + i] > 0) { const d = (i - ci) ** 2 + (j - cj) ** 2; if (d < bd) { bd = d; best = j * nx + i; } } return best; }, s = id(a), e = id(b); if (s < 0 || e < 0) return null;
  const dist = new Float64Array(nx * ny).fill(Infinity), from = new Int32Array(nx * ny).fill(-1), heap: [number, number][] = [[0, s]]; dist[s] = 0; const up = (x: [number, number]) => { let i = heap.length; heap.push(x); while (i) { const u = (i - 1) >> 1; if (heap[u][0] <= x[0]) break; heap[i] = heap[u]; i = u; } heap[i] = x; }, pop = () => { const t = heap[0], l = heap.pop()!; if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= l[0]) break; heap[i] = heap[c]; i = c; } heap[i] = l; } return t; };
  while (heap.length) { const [c, v] = pop(); if (v === e) break; if (c > dist[v]) continue; const i = v % nx, j = (v / nx) | 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const x = i + di, y = j + dj; if (x < 0 || y < 0 || x >= nx || y >= ny) continue; const u = y * nx + x; if (f.z[u] <= 0) continue; const w = c + Math.hypot(di, dj) * (1 + 5 / (0.6 + f.z[u] / cell)); if (w < dist[u]) { dist[u] = w; from[u] = v; up([w, u]); } } }
  if (from[e] < 0) return null; let pts: [number, number][] = []; for (let v = e; v >= 0; v = from[v]) pts.push([f.x0 + (v % nx) * cell, f.y0 + ((v / nx) | 0) * cell]); pts.reverse(); for (let r = 0; r < 30; r++) pts = pts.map((q, i) => (i && i < pts.length - 1 ? [(pts[i - 1][0] + 2 * q[0] + pts[i + 1][0]) / 4, (pts[i - 1][1] + 2 * q[1] + pts[i + 1][1]) / 4] : q)); return [a, ...pts.slice(1, -1), b];
}
/** Lake and mountains as a three-ink poster: the hills are only their lit and shaded sides, the water one bold shape that runs into the panel of type, and the boat's way dotted across it. */
export function ferry(d: Design) {
  const k = new Kit(d), { W, H, S, p, m } = k, t = loadTerrain(d.terrainId), tall = H > W * 1.15, paper = p.night.haze; k.background = paper;
  const src = [terrainCredit(t.sources), 'osm'], em = k.bs(4.8), rows = [k.words(d.subtitle, d.inscription, fmtDate(d.date)), k.coords(d.spot)].filter(Boolean), foam = readable(p.lake, p.paper), type = contrast(p.lake, paper) > 3 ? paper : foam, tb = k.titleBlock(d.title, type, m, 0, W - 2 * m, S * (tall ? 0.42 : 0.2), { max: S * 0.24, maxLines: tall ? 3 : 2 }, []), panel = m * 0.95 + (tb.em ? tb.bottom - tb.top : 0) + em * 0.75 + rows.length * em * 1.42 + k.creditHeight(src) + m * 0.75, foot = H - panel;
  const cy = foot / 2, F = flat(clampView(d.tview, t, W, H, cy / H), S, W / 2, cy), page: Box = { x0: -6, y0: -6, x1: W + 6, y1: foot + 4 }, world = F.world(page), cell = Math.max(0.6 * k.k, 0.5), g = blur(pageGrid(t, F, page, cell), 1), { nx, ny } = g, sh = new Float64Array(nx * ny), mpm = 1 / F.s;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = g.z[j * nx + Math.max(0, i - 1)], b = g.z[j * nx + Math.min(nx - 1, i + 1)], c = g.z[Math.max(0, j - 1) * nx + i], e = g.z[Math.min(ny - 1, j + 1) * nx + i]; sh[j * nx + i] = -(((b - a) * 0.78 + (e - c) * 0.62) / (2 * cell * mpm)); }
  // only real sheets of water: anything narrower than a pen stroke is left out
  const wide = (q: Float64Array[]) => { const r = q[0]; let per = 0; for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; per += Math.hypot(r[j] - r[i], r[j + 1] - r[i + 1]); } const a = Math.abs(ringArea(r)); return (2 * a * F.s) / per > 1.6 * k.k && a * F.s * F.s > (5 * k.k) ** 2; }, shape = polygons(t.water.filter(wide), F.f, world), fld = shoreField(shape, page, Math.max(0.5 * k.k, 0.42));
  // the ground may slope either way of the light; three flat inks, softened so each cut is one clean edge
  const S2 = blur({ ...g, z: sh }, 1), dark = blur({ ...g, z: sh.map(v => -v) }, 1), warm = p.night.sky, [a1] = bands(dark, [0.17], 14), [a2] = bands(dark, [0.5], 14), [l1] = bands(S2, [0.3], 14);
  const land = [fill(l1, mix(paper, p.paper, 0.8), { evenodd: true }), fill(a1, mix(paper, warm, 0.6), { evenodd: true }), fill(a2, mix(warm, p.accent, 0.25), { evenodd: true })];
  const clean = rounded(bands(blur(fld, 2), [k.lw(0.35)], 12)[0], k.lw(0.5)), [halo] = bands(blur(fld, 1), [-k.lw(1.5)], 12); k.push(group([...land, fill(halo, paper, { evenodd: true }), fill(clean, p.lake, { evenodd: true })], new Path().rect(-8, -8, W + 16, foot + 8.2)), fill(new Path().rect(-8, foot, W + 16, panel + 8), p.lake));
  const at = (q: { lat: number; lon: number }) => F.f(...localFrame(t).fwd(q)), stops = d.markers.map(at), big = shoreField(shape, page, Math.max(1.1 * k.k, 0.9)); for (let i = 1; i < stops.length; i++) { const w = byWater(big, stops[i - 1], stops[i]); if (!w) continue; const q = new Path(); w.forEach((v, j) => (j ? q.lineTo(...v) : q.moveTo(...v))); k.push(stroke(q, foam, k.lw(1.3), { dash: [k.lw(0.02), k.lw(2.9)] })); }
  k.markers(at, { halo: p.paper, ink: p.ink, accent: p.accent, core: p.accent, scale: 0.85, labelInk: p.ink, area: { x0: 0, y0: 0, x1: W, y1: foot } });
  let y = foot + m * 0.95; if (tb.em) y = k.titleBlock(d.title, type, m, y, W - 2 * m, S * (tall ? 0.42 : 0.2), { max: S * 0.24, maxLines: tall ? 3 : 2 }).bottom; y += em * 0.75; rows.forEach((r, i) => { y += em * (i ? 1.42 : 1.1); k.body(r, foam, m, y, 4.8, { width: W - 2 * m, font: i ? k.t.figures : k.t.body }); }); k.credit(src, foam, m, H - m * 0.7);
  return k.scene('Late ferry', { view: F.view, origin: t, metresPerMm: mpm, sourceToleranceM: t.cell });
}
