import { loadTerrain } from '../data/terrain';
import { contrast, mix, readable } from '../engine/color';
import type { Source } from '../engine/credits';
import type { Design, RouteInput } from './design';
import { resampleLocal } from '../engine/track';
import { clampView, fill, flat, fmtDate, fmtInt, group, Kit, Path, polygons, polylines, stroke } from './kit';
import { bands, blur, pageGrid, routeLine, routeOnTerrain } from './terrainkit';
import { formatLatLon } from '../engine/geo';

/** Nineteenth-century relief: short strokes running straight downhill, fatter where it is steeper, thinner where the light falls. */
export function hachure(d: Design, route: RouteInput | null) {
  const k = new Kit(d), { W, H, p, m } = k, t = loadTerrain(d.terrainId), R = route && d.showRoute && routeOnTerrain(t, route) ? route : null;
  const F = flat(clampView(d.tview, t, W, H, 0.46), W, W / 2, H * 0.46), area = { x0: -6, y0: -6, x1: W + 6, y1: H + 6 }, cell = Math.max(0.8 * k.k, 0.62), g = blur(pageGrid(t, F, area, cell), 2);
  let lo = Infinity, hi = -Infinity; for (const v of g.z) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const zAt = (x: number, y: number) => { const a = Math.max(0, Math.min(g.nx - 1.001, (x - g.x0) / cell)), b = Math.max(0, Math.min(g.ny - 1.001, (y - g.y0) / cell)), i = a | 0, j = b | 0, u = a - i, v = b - j, q = j * g.nx + i; return (g.z[q] * (1 - u) + g.z[q + 1] * u) * (1 - v) + (g.z[q + g.nx] * (1 - u) + g.z[q + g.nx + 1] * u) * v; };
  const mPerMm = 1 / F.s, grad = (x: number, y: number): [number, number] => { const e = cell; return [(zAt(x + e, y) - zAt(x - e, y)) / (2 * e * mPerMm), (zAt(x, y + e) - zAt(x, y - e)) / (2 * e * mPerMm)]; };
  const levelsN = 34, step = Math.max(10, Math.round((hi - lo) / levelsN / 10) * 10), levels: number[] = []; for (let v = Math.ceil(lo / step) * step; v < hi; v += step) levels.push(v);
  // keep-out mask: route halo and title plate
  const maskC = k.lw(1.6), mask = new Set<number>(), key = (x: number, y: number) => Math.floor((x + 50) / maskC) * 4096 + Math.floor((y + 50) / maskC);
  if (R) for (const q of resampleLocal(R.track, t, 2400)) { const [x, y] = F.f(q.x, q.y); mask.add(key(x, y)); }
  const near = (x: number, y: number) => R !== null && (mask.has(key(x, y)) || mask.has(key(x + maskC * 0.7, y)) || mask.has(key(x - maskC * 0.7, y)) || mask.has(key(x, y + maskC * 0.7)) || mask.has(key(x, y - maskC * 0.7)));
  const space = k.lw(0.82), maxLen = k.lw(5.2), ink = new Path(); let count = 0; const lines = bands(g, levels, 6);
  for (const L of lines) {
    let i = 0, carry = 0, sx = 0, sy = 0, px = 0, py = 0;
    const seg = (ax: number, ay: number, bx: number, by: number) => {
      const len = Math.hypot(bx - ax, by - ay); if (len < 1e-6) return; const onEdge = (ax <= g.x0 + cell && bx <= g.x0 + cell) || (ay <= g.y0 + cell && by <= g.y0 + cell) || (ax >= area.x1 - cell && bx >= area.x1 - cell) || (ay >= area.y1 - cell && by >= area.y1 - cell); if (onEdge) return;
      while (carry <= len) {
        const f = carry / len; let x = ax + (bx - ax) * f, y = ay + (by - ay) * f; carry += space; const [gx, gy] = grad(x, y), sl = Math.hypot(gx, gy); if (sl < 0.06) continue;
        const z0 = zAt(x, y), deg = (Math.atan(sl) * 180) / Math.PI, light = (-gx * -0.7071 + -gy * -0.7071) / sl; // light from the north-west; page y is down
        const wt = Math.min(1, (deg - 2) / 40) ** 0.85 * (0.78 - 0.42 * light), w = Math.min(space * 0.92, Math.max(k.lw(0.09, 0.07), space * wt)); const pts: [number, number][] = [[x, y]]; let run = 0, blocked = near(x, y); const h = cell * 0.9;
        while (run < maxLen && !blocked) { const [a, b] = grad(x, y), q = Math.hypot(a, b); if (q < 0.03) break; x -= (a / q) * h; y -= (b / q) * h; run += h; if (near(x, y)) { blocked = true; break; } pts.push([x, y]); if (z0 - zAt(x, y) >= step * 0.9) break; }
        if (pts.length < 2) continue; const [e0, e1] = [pts[0], pts[pts.length - 1]], mid = pts[pts.length >> 1], dx = e1[0] - e0[0], dy = e1[1] - e0[1], ll = Math.hypot(dx, dy); if (ll < space * 0.45) continue; const nx = -dy / ll, ny = dx / ll, a = w / 2, b = w * 0.4, c = w * 0.16;
        ink.poly(pts.length > 3 ? [e0[0] + nx * a, e0[1] + ny * a, mid[0] + nx * b, mid[1] + ny * b, e1[0] + nx * c, e1[1] + ny * c, e1[0] - nx * c, e1[1] - ny * c, mid[0] - nx * b, mid[1] - ny * b, e0[0] - nx * a, e0[1] - ny * a] : [e0[0] + nx * a, e0[1] + ny * a, e1[0] + nx * c, e1[1] + ny * c, e1[0] - nx * c, e1[1] - ny * c, e0[0] - nx * a, e0[1] - ny * a]); count++;
      } carry -= len;
    };
    for (const o of L.ops) { if (o === 0) { sx = px = L.xy[i++]; sy = py = L.xy[i++]; carry = space * 0.5; } else if (o === 1) { const x = L.xy[i++], y = L.xy[i++]; seg(px, py, x, y); px = x; py = y; } else if (o === 3) seg(px, py, sx, sy); }
  }
  const world = F.world(area), art = [fill(ink, p.ink)] as any[]; const st = polylines(t.streams, F.f, world); if (!st.empty) art.push(stroke(st, p.paper, k.lw(0.9)), stroke(st, mix(p.ink, p.water, 0.45), k.lw(0.26)));
  const lake = polygons(t.water, F.f, world); if (!lake.empty) art.push(fill(lake, p.water, { evenodd: true }), stroke(lake, p.ink, k.lw(0.3)));
  const score = (c: string) => Math.min(contrast(c, p.paper), contrast(c, p.ink)), routeC = score(p.accent) >= 2 ? p.accent : score(p.pop) >= score(p.accent) ? p.pop : p.accent;
  if (R) art.push(...routeLine(k, R, t, F, p.paper, routeC, 1.8)); k.push(...art);
  // cartouche: a bite out of the sheet, bottom left, or top left when the route runs under it
  const tw = W * 0.6, rows = [[d.subtitle, fmtDate(d.date)].filter(Boolean).join('   '), d.inscription || formatLatLon(t)].filter(Boolean), em = k.bs(4.4), probe = k.titleBlock(d.title, p.ink, m, 0, tw - m * 1.6, W * 0.2, { max: W * 0.13, maxLines: 2, bias: 1.7 }, []), ph = m * 0.8 + probe.bottom + rows.length * em * 1.45 + em * 0.35 + m * 0.4 + k.bs(2.1) * 2.6 + m * 0.35;
  const under = (a: number, b: number) => (R ? resampleLocal(R.track, t, 400).filter(q => { const [x, y] = F.f(q.x, q.y), g = k.lw(5); return x < tw + g && y > a - g && y < b + g; }).length : 0); const up = under(H - ph, H) > under(0, ph), y0 = up ? 0 : H - ph, e = up ? ph : y0, far = up ? -8 : H + 8, s1 = up ? -1 : 1;
  k.push(fill(new Path().rect(-8, up ? -8 : y0, tw + 8, ph + 8), p.paper), stroke(new Path().moveTo(-8, e).lineTo(tw, e).lineTo(tw, far), p.ink, k.lw(0.5), { cap: 'butt' }), stroke(new Path().moveTo(-8, e + s1 * k.lw(1.3)).lineTo(tw - k.lw(1.3), e + s1 * k.lw(1.3)).lineTo(tw - k.lw(1.3), far), p.ink, k.lw(0.18), { cap: 'butt' })); let y = k.titleBlock(d.title, p.ink, m, y0 + m * 0.8, tw - m * 1.6, W * 0.2, { max: W * 0.13, maxLines: 2, bias: 1.7 }).bottom;
  rows.forEach((r, i) => { y += em * (i ? 1.4 : 1.75); k.body(r, p.ink, m, y, 4.4, { width: tw - m * 1.6 }); });
  const src: Source[] = ['terrain', 'osm']; if (R) src.push(R.sample ? 'sample' : 'gpx'); k.credit(src, readable(p.paper, mix(p.ink, p.paper, 0.2), p.ink), m, y0 + ph - m * 0.42, { width: tw - m * 1.6 });
  void group; k.notes.push(`${fmtInt(count)} strokes drawn downhill, ${step} m apart`); return k.scene('Hachure', { view: F.view, metresPerMm: mPerMm, sourceToleranceM: 16 });
}
