import { loadPlace } from '../data/places';
import { buildingsNear } from '../data/buildings';
import { localFrame } from '../engine/geo';
import { mix, readable, wanted } from '../engine/color';
import { bounds, inPolygon } from '../engine/graph';
import type { Design, RouteInput } from './design';
import { addRing, clampView, fill, flat, fmtDate, Kit, Path, polygons, stroke, STREET_M, polylines, type Box } from './kit';
import { routeLine } from './terrainkit';

/** Index of the building that contains a point, or the nearest one. */
export function buildingAt(shapes: Float64Array[][], x: number, y: number) { let bi = -1, bd = Infinity; shapes.forEach((s, i) => { const b = bounds(s[0]); if (x > b[0] && x < b[2] && y > b[1] && y < b[3] && inPolygon(s, x, y)) { bi = i; bd = 0; return; } if (!bd) return; const dx = Math.max(b[0] - x, 0, x - b[2]), dy = Math.max(b[1] - y, 0, y - b[3]); if (dx * dx + dy * dy > bd * bd) return; for (let j = 0, r = s[0]; j < r.length; j += 2) { const k = (j + 2) % r.length, ex = r[k] - r[j], ey = r[k + 1] - r[j + 1], L = ex * ex + ey * ey, t = L ? Math.max(0, Math.min(1, ((x - r[j]) * ex + (y - r[j + 1]) * ey) / L)) : 0, d = Math.hypot(r[j] + ex * t - x, r[j + 1] + ey * t - y); if (d < bd) { bd = d; bi = i; } } }); return bi; }

/** The neighbourhood by its buildings. A few minutes' walk around one door is printed solid; past that the town goes quiet. */
export function doorstep(d: Design, route: RouteInput | null = null) {
  const k = new Kit(d), { W, H, S, p, m } = k, place = loadPlace(d.placeId); k.background = p.paper; const tall = H > W * 1.15, foot = H - S * (tall ? 0.27 : 0.2), cx = W / 2, cy = tall ? foot * 0.5 : foot * 0.5, spot = d.markers[0] ?? d.spot;
  const F = flat(clampView(d.view, place, W, H, cy / H), S, cx, cy), page: Box = { x0: -6, y0: -6, x1: W + 6, y1: H + 6 }, world = F.world(page), at = localFrame(place).fwd, [sx, sy] = at(spot), reach = Math.hypot(Math.max(Math.abs(world.x0 - sx), Math.abs(world.x1 - sx)), Math.max(Math.abs(world.y0 - sy), Math.abs(world.y1 - sy)));
  const B = buildingsNear(spot, reach, place), home = buildingAt(B.shapes, sx, sy), walk = Math.min(400, (d.view.span || 1500) * 0.36), inside = new Path(), outside = new Path(), door = new Path(); let count = 0;
  B.shapes.forEach((s, i) => { const b = bounds(s[0]); if (b[2] < world.x0 || b[0] > world.x1 || b[3] < world.y0 || b[1] > world.y1) return; const near = Math.hypot((b[0] + b[2]) / 2 - sx, (b[1] + b[3]) / 2 - sy) <= walk, q = i === home ? door : near ? inside : outside; if (near) count++; for (const r of s) addRing(q, r, F.f, true); });
  const green = mix(p.park, p.paper, 0.12), quiet = mix(p.paper, p.ink, 0.17), lane = mix(p.paper, p.tiles[1], 0.42);
  k.push(fill(polygons(place.parks, F.f, world), green, { evenodd: true }), fill(polygons(place.water, F.f, world), p.water, { evenodd: true }));
  for (let c = 5; c >= 0; c--) { const q = polylines(place.streets[c], F.f, world); if (!q.empty) k.push(stroke(q, lane, Math.max(k.lw(0.4), STREET_M[c] * F.s * 0.52))); }
  k.push(fill(outside, quiet, { evenodd: true }), fill(inside, p.ink, { evenodd: true }));
  if (route && d.showRoute) k.push(...routeLine(k, route, place, F, p.paper, p.accent, 1.6));
  const [X, Y] = F.f(sx, sy), hot = wanted(p.paper, p.accent, p.ink), ring = new Path().ellipse(X, Y, walk * F.s); k.push(stroke(ring, hot, k.lw(0.55), { dash: [k.lw(0.02), k.lw(2.1)] }));
  if (d.markers.some(q => q.style !== 'none')) k.push(stroke(door, p.paper, k.lw(2.2)), fill(door, hot, { evenodd: true })); else k.push(fill(door, p.ink, { evenodd: true }));
  k.push(fill(new Path().rect(-8, foot, W + 16, H - foot + 8), p.paper)); k.markers(q => F.f(...at(q)), { halo: p.paper, ink: p.ink, accent: hot, core: p.paper, area: { x0: 0, y0: 0, x1: W, y1: foot }, scale: 1.05 });
  const soft = readable(p.paper, mix(p.ink, p.paper, 0.25), p.ink), walkN = Math.round(walk / 80), rows = [k.words(d.subtitle, d.inscription), k.words(fmtDate(d.date), k.coords(spot))];
  k.foot({ x: m, w: W - 2 * m, y: H - m * 0.72, rows, ink: p.ink, soft, credits: ['osm'], h: H - foot - m * 1.45 - k.bs(4.4) * 2.8, max: S * 0.135, maxLines: 2, mm: 4.4 });
  k.notes.push(`${count.toLocaleString('en-US')} buildings within ${walkN} minutes’ walk are printed solid`); return k.scene('Doorstep', { view: F.view, origin: place, metresPerMm: 1 / F.s, sourceToleranceM: place.tolerance });
}
