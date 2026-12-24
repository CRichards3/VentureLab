import { contours } from 'd3-contour';
import { elevationAt, type Terrain } from '../data/terrain';
import { localFrame } from '../engine/geo';
import { resampleLocal } from '../engine/track';
import type { RouteInput } from './design';
import { fill, Path, stroke, type Box, type flat, type Kit } from './kit';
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
/** closed rings (page mm) of the region at or above each level */
export function bands(g: Grid, levels: number[], minRing = 12) {
  const mk = contours().size([g.nx, g.ny]).smooth(true); return levels.map(v => {
    const p = new Path(); const c = mk.contour(g.z as unknown as number[], v);
    for (const poly of c.coordinates) for (const ring of poly) { if (ring.length < minRing) continue; p.poly(ring.slice(0, -1).flatMap(([x, y]) => [g.x0 + (x - 0.5) * g.cell, g.y0 + (y - 0.5) * g.cell])); } return p;
  });
}
/** Does enough of the route fall on this baked terrain? */
export function routeOnTerrain(t: { lon: number; lat: number; hx: number; hy: number }, r: RouteInput | null) {
  if (!r) return false; const f = localFrame(t), s = resampleLocal(r.track, t, 60); void f; return s.filter(q => Math.abs(q.x) < t.hx && Math.abs(q.y) < t.hy).length >= 54;
}
/** route line with a casing so it reads over any band colour */
export function routeLine(k: Kit, r: RouteInput, t: { lon: number; lat: number }, F: ReturnType<typeof flat>, casing: string, color: string, w = 1.5) {
  const s = resampleLocal(r.track, t, 700), p = new Path(); s.forEach((q, i) => { const [x, y] = F.f(q.x, q.y); if (i) p.lineTo(x, y); else p.moveTo(x, y); });
  const a = F.f(s[0].x, s[0].y), b = F.f(s[699].x, s[699].y), R = k.lw(2.3), dot = contrast(color, casing) > 2 ? casing : k.p.ink;
  return [stroke(p, casing, k.lw(w * 2.1)), stroke(p, color, k.lw(w)), fill(new Path().ellipse(...a, R), casing), fill(new Path().ellipse(...a, R * 0.66), color), fill(new Path().ellipse(...a, R * 0.3), dot), fill(new Path().rect(b[0] - R, b[1] - R, 2 * R, 2 * R), casing), fill(new Path().rect(b[0] - R * 0.66, b[1] - R * 0.66, 1.32 * R, 1.32 * R), color)];
}
