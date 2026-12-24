import { loadPlace } from '../data/places';
import { localFrame } from '../engine/geo';
import { mix, readable } from '../engine/color';
import { network, pushLine, type Seg } from '../engine/graph';
import type { SceneNode } from '../engine/scene';
import type { Design, RouteInput } from './design';
import { clampView, fill, flat, fmtDate, Kit, Path, polygons, polylines, stroke, type Box } from './kit';
import { routeLine } from './terrainkit';

export const LINE_LOOKS = [{ id: 'corners', name: 'Corners', line: 'No streets at all: one mark for every street corner' }, { id: 'streets', name: 'Streets', line: 'Two weights of hairline, water left empty' }];
/** The quiet one. Either every corner of the place as a single mark, or its streets in two weights. Water is empty paper. */
export function fineline(d: Design, route: RouteInput | null = null) {
  const k = new Kit(d), { W, H, S, p, m } = k, place = loadPlace(d.placeId), look = d.variant === 'streets' ? 'streets' : 'corners'; k.background = p.paper; const tall = H > W * 1.15;
  const F = flat(clampView(d.view, place, W, H, 0.45), S, W / 2, H * 0.45), page: Box = { x0: -6, y0: -6, x1: W + 6, y1: H + 6 }, world = F.world(page), at = localFrame(place).fwd, art: SceneNode[] = [], foot = H - (tall ? S * 0.215 : S * 0.17);
  const wet = polygons(place.water, F.f, world); art.push(fill(polygons(place.parks, F.f, world), mix(p.paper, p.ink, 0.035), { evenodd: true }), fill(wet, p.paper, { evenodd: true }));
  if (look === 'corners') {
    const segs: Seg[] = []; place.streets.forEach((ls, c) => ls.forEach(l => { const b = l[0]; pushLine(segs, Array.from(b, v => v * 4), c); })); const n = network(segs), R = [2.35, 2.05, 1.7, 1.35, 1.0, 0.72], bins = R.map(() => new Path()), scale = Math.min(1.25, Math.max(0.5, 5200 / (d.view.span || 5200))), taken = new Set<number>(), cell = k.lw(0.62 * scale); let count = 0;
    const order = n.out.map((o, i) => [o.length >= 3 ? Math.min(...o.map(e => n.c[e])) : 9, i]).filter(q => q[0] < 9).sort((a, b) => a[0] - b[0]);
    for (const [c, i] of order) { const [x, y] = F.f(n.x[i] / 4, n.y[i] / 4); if (x < -6 || y < -6 || x > W + 6 || y > H + 6) continue; const gx = Math.round(x / cell), gy = Math.round(y / cell); let near = false; for (let a = -1; a <= 1 && !near; a++) for (let b = -1; b <= 1; b++) if (taken.has((gx + a) * 8192 + gy + b)) { near = true; break; } if (near) continue; taken.add(gx * 8192 + gy); bins[c].dot(x, y); count++; }
    bins.forEach((b, i) => { if (!b.empty) art.push(stroke(b, i < 2 ? p.accent === p.ink ? p.ink : p.ink : p.ink, k.lw(R[i] * scale))); }); k.notes.push(`${count.toLocaleString('en-US')} street corners`); art.push(stroke(wet, mix(p.paper, p.ink, 0.5), k.lw(0.2)));
  } else {
    art.push(stroke(wet, mix(p.paper, p.ink, 0.45), k.lw(0.16))); const line = (cs: number[]) => { const q = new Path(); for (const c of cs) q.add(polylines(place.streets[c], F.f, world)); return q; };
    art.push(stroke(line([5, 4]), mix(p.ink, p.paper, 0.18), k.lw(0.26)), stroke(line([3]), p.ink, k.lw(0.42)), stroke(line([2, 1, 0]), p.ink, k.lw(0.95)));
  }
  if (route && d.showRoute) art.push(...routeLine(k, route, place, F, p.paper, p.accent, 1.4));
  k.push(...art); k.push(fill(new Path().rect(-8, foot, W + 16, H - foot + 8), p.paper));
  k.markers(q => F.f(...at(q)), { halo: p.paper, ink: p.ink, accent: p.accent, core: p.ink, area: { x0: 0, y0: 0, x1: W, y1: foot }, scale: 0.62 });
  const soft = readable(p.paper, mix(p.ink, p.paper, 0.3), p.ink), rows = [k.words(d.subtitle, d.inscription), k.words(fmtDate(d.date), k.coords(d.spot))];
  k.foot({ x: m, w: W - 2 * m, y: H - m * 0.72, rows, ink: p.ink, soft, credits: ['osm'], h: H - foot - m * 1.55 - k.bs(3.8) * 2.7, max: S * 0.075, maxLines: 1, mm: 3.8 });
  return k.scene('Fine line', { view: F.view, origin: place, metresPerMm: 1 / F.s, sourceToleranceM: place.tolerance });
}
