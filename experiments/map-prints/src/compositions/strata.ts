import { loadTerrain } from '../data/terrain';
import { median } from './util';
import { ringArea } from '../engine/graph';
import { elevationAt } from '../data/terrain';
import { best, contrast, mix, ramp, readable, shade, wanted } from '../engine/color';
import { terrainCredit, type Credit } from '../engine/credits';
import { localFrame } from '../engine/geo';
import type { Design, RouteInput } from './design';
import { clampView, fill, flat, fmtDate, fmtInt, group, Kit, Path, polygons, stroke } from './kit';
import { bands, blur, pageGrid, routeLine, routeOnTerrain } from './terrainkit';
import { clock } from '../engine/track';

/** The mountain as a stack of cut paper: one sheet per height band, each casting a hard shadow on the one below. */
export function strata(d: Design, route: RouteInput | null) {
  const k = new Kit(d), { W, H, S, p, m } = k, t = loadTerrain(d.terrainId); const R = route && d.showRoute && routeOnTerrain(t, route) ? route : null;
  const fh = H > W * 1.15 ? H * 0.185 : S * 0.225, area = { x0: -6, y0: -6, x1: W + 6, y1: H - fh + 4 }, F = flat(clampView(d.tview, t, W, H - fh), S, W / 2, (H - fh) / 2);
  const g = blur(pageGrid(t, F, area, Math.max(0.9 * k.k, 0.7)), 2); let lo = Infinity, hi = -Infinity; for (const v of g.z) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const ft = d.unit === 'mi', M = ft ? 0.3048 : 1, raw = (hi - lo) / M / 20, step = ([10, 20, 25, 30, 40, 50, 60, 75, 80, 100, 150, 200, 250, 300, 400, 500, 600, 800, 1000].find(v => v >= raw) ?? 1500) * M, high = (v: number) => (ft ? `${fmtInt(v / 0.3048)} ft` : `${fmtInt(v)} m`), first = Math.ceil(lo / step) * step, levels: number[] = []; for (let v = first; v < hi; v += step) levels.push(v);
  const n = levels.length, col = (i: number) => ramp(p.ramp, (i + 1) / n), rings = bands(g, levels); const dx = k.lw(0.75), dy = k.lw(1.05);
  const big = (q: Float64Array[]) => Math.abs(ringArea(q[0])) * F.s * F.s > (1.7 * k.k) ** 2, lakes = t.water.filter(big).map(q => q.filter((r, i) => !i || Math.abs(ringArea(r)) * F.s * F.s > (1.3 * k.k) ** 2)).map(q => { const r = q[0], e: number[] = []; for (let i = 0; i < r.length; i += 2) e.push(elevationAt(t, r[i], r[i + 1])); e.sort((a, b) => a - b); return { q, e: median(e), fall: e[Math.floor(e.length * 0.95)] - e[Math.floor(e.length * 0.05)] }; }); const art = [fill(new Path().rect(-8, -8, W + 16, H + 16), ramp(p.ramp, 0))]; const water = contrast(p.water, ramp(p.ramp, 0.3)) > 1.3 ? p.water : p.pop;
  const lake = (a: number, b: number, under: string) => { const fs = lakes.filter(l => l.fall <= step * 0.5 && l.e >= a && l.e < b).map(l => l.q); if (!fs.length) return; const q = polygons(fs, F.f, F.world(area)); art.push(fill(q, shade(under, 0.62), { evenodd: true }), group([fill(q.map((x, y) => [x + dx, y + dy]), water, { evenodd: true })], q) as any); };
  lake(-1e9, levels[0] ?? 1e9, col(0));
  rings.forEach((r, i) => { const under = i ? col(i - 1) : ramp(p.ramp, 0); art.push(fill(r.map((x, y) => [x + dx * 1.7, y + dy * 1.7]), shade(under, 0.87), { evenodd: true }), fill(r.map((x, y) => [x + dx * 0.8, y + dy * 0.8]), shade(under, 0.72), { evenodd: true }), fill(r, col(i), { evenodd: true })); lake(levels[i], levels[i + 1] ?? 1e9, col(i)); });
  { const run = polygons(lakes.filter(l => l.fall > step * 0.5).map(l => l.q), F.f, F.world(area)); if (!run.empty) { const cold = wanted(ramp(p.ramp, 0.1), p.water, p.pop, 2.2); art.push(stroke(run, shade(ramp(p.ramp, 0.08), 0.8), k.lw(2)), { k: 'path', path: run, fill: cold, evenodd: true, stroke: cold, w: k.lw(0.95) }); } }
  if (R) { const mid = ramp(p.ramp, 0.55), c = [p.accent, p.pop, p.ink].sort((a, b) => Math.min(contrast(b, mid), 3) - Math.min(contrast(a, mid), 3))[0]; art.push(...routeLine(k, R, t, F, best(c, p.paper, p.ink), c, 1.35) as any); }
  k.push(group(art, new Path().rect(-8, -8, W + 16, H - fh + 8)));
  // foot: title left, height key right (the actual sheets, in order)
  const y0 = H - fh, kw = W * 0.25, kx = W - m - kw, kh = fh - m * 2.0, cell = kw / (n + 1); for (let i = 0; i <= n; i++) k.push(fill(new Path().rect(kx + i * cell, y0 + m * 0.55 + (kh * (n - i) * 0.72) / n, cell + 0.02, kh * 0.28 + (kh * i * 0.72) / n), i ? col(i - 1) : ramp(p.ramp, 0)));
  k.body(high(lo), p.ink, kx, y0 + m * 0.55 + kh + k.bs(2.8) * 1.2, 2.8, { font: k.t.figures }); k.body(high(hi), p.ink, W - m, y0 + m * 0.55 + kh + k.bs(2.8) * 1.2, 2.8, { align: 'right', font: k.t.figures });
  const tw = kx - m * 1.7, em = k.bs(4.6), tb = k.titleBlock(d.title, p.ink, m, y0 + m * 0.62, tw, fh - m * 1.55 - em * 3.35, { max: S * 0.17, maxLines: 2 }); let y = tb.bottom;
  const l2 = R ? [`${(R.track.length / (d.unit === 'km' ? 1000 : 1609.344)).toFixed(1)} ${d.unit}`, R.track.seconds ? clock(R.track.seconds, true) : '', `${d.unit === 'km' ? fmtInt(R.track.gain) + ' m' : fmtInt(R.track.gain * 3.28084) + ' ft'} climbed`].filter(Boolean).join('   ') : `${high(step)} between sheets`;
  y += em * 1.8; k.body([d.subtitle, fmtDate(d.date)].filter(Boolean).join('   '), p.ink, m, y, 4.6, { width: tw }); y += k.bs(4) * 1.45; k.body([l2, d.inscription].filter(Boolean).join('   '), p.ink, m, y, 4, { width: tw, font: k.t.figures });
  const src: Credit[] = [terrainCredit(t.sources)]; if (t.water.length) src.push('osm'); if (R) src.push(R.sample ? 'sample' : 'gpx'); k.credit(src, readable(p.paper, mix(p.ink, p.paper, 0.25), p.ink), m, H - m * 0.42);
  k.notes.push(`${n + 1} sheets, ${high(step)} apart`); return k.scene('Strata', { view: F.view, origin: t, metresPerMm: 1 / F.s, sourceToleranceM: 16 });
}
