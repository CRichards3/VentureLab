import { contours } from 'd3-contour';
import { elevationAt, type Terrain } from '../data/terrain';
import { localFrame } from '../engine/geo';
import { resampleLocal } from '../engine/track';
import type { RouteInput } from './design';
import { fill, Path, stroke, type Box, type Proj, type flat, type Kit } from './kit';
import { contrast } from '../engine/color';

/** Re-samples the terrain on a page-aligned lattice (≈ cellMm on paper) so contours are smooth at print size. */
export function pageGrid(t: Terrain, F: ReturnType<typeof flat>, area: Box, cellMm: number) {
  const nx = Math.ceil((area.x1 - area.x0) / cellMm) + 1, ny = Math.ceil((area.y1 - area.y0) / cellMm) + 1, z = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const [x, y] = F.inv(area.x0 + i * cellMm, area.y0 + j * cellMm); z[j * nx + i] = elevationAt(t, x, y); }
  return { nx, ny, z, cell: cellMm, x0: area.x0, y0: area.y0 };
}
export type Grid = ReturnType<typeof pageGrid>;
export function blur(g: Grid, passes: number) {
  const { nx, ny } = g; let a = g.z; for (let p = 0; p < passes; p++) { const b = new Float64Array(a.length); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const c = (x: number, y: number) => a[Math.max(0, Math.min(ny - 1, y)) * nx + Math.max(0, Math.min(nx - 1, x))]; b[j * nx + i] = (4 * c(i, j) + 2 * (c(i - 1, j) + c(i + 1, j) + c(i, j - 1) + c(i, j + 1)) + c(i - 1, j - 1) + c(i + 1, j - 1) + c(i - 1, j + 1) + c(i + 1, j + 1)) / 16; } a = b; } return { ...g, z: a };
}
/** Eases the corners of a straight-edged outline by at most r mm, so surveyed corners do not look cut at close range. */
export function rounded(p: Path, r: number) {
  const out = new Path(); let i = 0, ring: number[] = []; const flush = () => { const n = ring.length / 2; if (n < 4) { out.poly(ring); ring = []; return; } for (let a = 0; a < n; a++) { const q = (a + n - 1) % n, b = (a + 1) % n, x = ring[a * 2], y = ring[a * 2 + 1], ux = ring[q * 2] - x, uy = ring[q * 2 + 1] - y, vx = ring[b * 2] - x, vy = ring[b * 2 + 1] - y, U = Math.hypot(ux, uy) || 1, V = Math.hypot(vx, vy) || 1, s = Math.min(r, U * 0.45), t = Math.min(r, V * 0.45), ax = x + (ux / U) * s, ay = y + (uy / U) * s, bx = x + (vx / V) * t, by = y + (vy / V) * t; if (a) out.lineTo(ax, ay); else out.moveTo(ax, ay); out.curveTo(ax + (x - ax) * 0.667, ay + (y - ay) * 0.667, bx + (x - bx) * 0.667, by + (y - by) * 0.667, bx, by); } out.close(); ring = []; };
  for (const o of p.ops) { if (o === 3) flush(); else { ring.push(p.xy[i], p.xy[i + 1]); i += 2; } } return out;
}
/** closed rings (page mm) of the region at or above each level */
export function bands(g: Grid, levels: number[], minRing = 12) {
  const mk = contours().size([g.nx, g.ny]).smooth(true); return levels.map(v => {
    const p = new Path(); const c = mk.contour(g.z as unknown as number[], v);
    for (const poly of c.coordinates) for (const ring of poly) { if (ring.length < minRing) continue; p.poly(ring.slice(0, -1).flatMap(([x, y]) => [g.x0 + (x - 0.5) * g.cell, g.y0 + (y - 0.5) * g.cell])); } return p;
  });
}
/** Nineteenth-century relief: short strokes running straight downhill, fatter where it is steeper, thinner where the light falls. */
export function downhill(k: Kit, g: Grid, area: Box, mPerMm: number, blockedAt: (x: number, y: number) => boolean, o: { levels?: number; space?: number; maxLen?: number; weight?: number; /** steepen the ground before drawing it, for gentle country at small scales */ exag?: number } = {}) {
  const cell = g.cell; mPerMm /= o.exag ?? 1; let lo = Infinity, hi = -Infinity; for (const v of g.z) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const zAt = (x: number, y: number) => { const a = Math.max(0, Math.min(g.nx - 1.001, (x - g.x0) / cell)), b = Math.max(0, Math.min(g.ny - 1.001, (y - g.y0) / cell)), i = a | 0, j = b | 0, u = a - i, v = b - j, q = j * g.nx + i; return (g.z[q] * (1 - u) + g.z[q + 1] * u) * (1 - v) + (g.z[q + g.nx] * (1 - u) + g.z[q + g.nx + 1] * u) * v; };
  const grad = (x: number, y: number): [number, number] => { const e = cell; return [(zAt(x + e, y) - zAt(x - e, y)) / (2 * e * mPerMm), (zAt(x, y + e) - zAt(x, y - e)) / (2 * e * mPerMm)]; };
  const raw = (hi - lo) / (o.levels ?? 34), step = raw < 10 ? Math.max(2, Math.round(raw)) : Math.round(raw / 10) * 10, levels: number[] = []; for (let v = Math.ceil(lo / step) * step; v < hi; v += step) levels.push(v);
  const space = k.lw(o.space ?? 0.82), maxLen = k.lw(o.maxLen ?? 5.2), ink = new Path(); let count = 0;
  for (const L of bands(g, levels, 6)) {
    let i = 0, carry = 0, sx = 0, sy = 0, px = 0, py = 0;
    const seg = (ax: number, ay: number, bx: number, by: number) => {
      const len = Math.hypot(bx - ax, by - ay); if (len < 1e-6) return; const onEdge = (ax <= g.x0 + cell && bx <= g.x0 + cell) || (ay <= g.y0 + cell && by <= g.y0 + cell) || (ax >= area.x1 - cell && bx >= area.x1 - cell) || (ay >= area.y1 - cell && by >= area.y1 - cell); if (onEdge) return;
      while (carry <= len) {
        const f = carry / len; let x = ax + (bx - ax) * f, y = ay + (by - ay) * f; carry += space; const [gx, gy] = grad(x, y), sl = Math.hypot(gx, gy); if (sl < 0.06) continue;
        const z0 = zAt(x, y), deg = (Math.atan(sl) * 180) / Math.PI, light = (-gx * -0.7071 + -gy * -0.7071) / sl; // light from the north-west; page y is down
        const wt = Math.min(1, (deg - 2) / 40) ** 0.85 * (0.78 - 0.42 * light) * (o.weight ?? 1), w = Math.min(space * 0.92, Math.max(k.lw(0.09, 0.09), space * wt)); const pts: [number, number][] = [[x, y]]; let run = 0, blocked = blockedAt(x, y); const h = cell * 0.9;
        while (run < maxLen && !blocked) { const [a, b] = grad(x, y), q = Math.hypot(a, b); if (q < 0.03) break; x -= (a / q) * h; y -= (b / q) * h; run += h; if (blockedAt(x, y)) { blocked = true; break; } pts.push([x, y]); if (z0 - zAt(x, y) >= step * 0.9) break; }
        if (pts.length < 2) continue; const [e0, e1] = [pts[0], pts[pts.length - 1]], mid = pts[pts.length >> 1], dx = e1[0] - e0[0], dy = e1[1] - e0[1], ll = Math.hypot(dx, dy); if (ll < space * 0.45) continue; const nx = -dy / ll, ny = dx / ll, a = w / 2, b = w * 0.4, c = w * 0.16;
        ink.poly(pts.length > 3 ? [e0[0] + nx * a, e0[1] + ny * a, mid[0] + nx * b, mid[1] + ny * b, e1[0] + nx * c, e1[1] + ny * c, e1[0] - nx * c, e1[1] - ny * c, mid[0] - nx * b, mid[1] - ny * b, e0[0] - nx * a, e0[1] - ny * a] : [e0[0] + nx * a, e0[1] + ny * a, e1[0] + nx * c, e1[1] + ny * c, e1[0] - nx * c, e1[1] - ny * c, e0[0] - nx * a, e0[1] - ny * a]); count++;
      } carry -= len;
    };
    for (const op of L.ops) { if (op === 0) { sx = px = L.xy[i++]; sy = py = L.xy[i++]; carry = space * 0.5; } else if (op === 1) { const x = L.xy[i++], y = L.xy[i++]; seg(px, py, x, y); px = x; py = y; } else if (op === 3) seg(px, py, sx, sy); }
  }
  return { ink, count, step, lo, hi };
}
/** Does enough of the route fall on this baked terrain? */
export function routeOnTerrain(t: { lon: number; lat: number; hx: number; hy: number }, r: RouteInput | null) {
  if (!r) return false; const f = localFrame(t), s = resampleLocal(r.track, t, 60); void f; return s.filter(q => Math.abs(q.x) < t.hx && Math.abs(q.y) < t.hy).length >= 54;
}
/** route line with a casing so it reads over any band colour */
export function routeLine(k: Kit, r: RouteInput, t: { lon: number; lat: number }, F: { f: Proj }, casing: string, color: string, w = 1.5) {
  const s = resampleLocal(r.track, t, 700), p = new Path(); s.forEach((q, i) => { const [x, y] = F.f(q.x, q.y); if (i) p.lineTo(x, y); else p.moveTo(x, y); });
  const a = F.f(s[0].x, s[0].y), b = F.f(s[699].x, s[699].y), R = k.lw(2.3), dot = contrast(color, casing) > 2 ? casing : k.p.ink;
  return [stroke(p, casing, k.lw(w * 2.1)), stroke(p, color, k.lw(w)), fill(new Path().ellipse(...a, R), casing), fill(new Path().ellipse(...a, R * 0.66), color), fill(new Path().ellipse(...a, R * 0.3), dot), fill(new Path().rect(b[0] - R, b[1] - R, 2 * R, 2 * R), casing), fill(new Path().rect(b[0] - R * 0.66, b[1] - R * 0.66, 1.32 * R, 1.32 * R), color)];
}
