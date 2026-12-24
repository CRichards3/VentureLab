import { loadPlace } from '../data/places';
import { buildingsNear } from '../data/buildings';
import { localFrame } from '../engine/geo';
import { mix, readable } from '../engine/color';
import { bounds, ringArea } from '../engine/graph';
import type { SceneNode } from '../engine/scene';
import type { Design } from './design';
import { buildingAt } from './doorstep';
import { addRing, clampView, fill, flat, fmtDate, group, Kit, Path, polygons, polylines, stroke, STREET_M, type Box } from './kit';

/** The town stood up in the dark with one building lit. Roofs, walls and pavements catch less of the lamp the further they are from it. */
export function lamplight(d: Design) {
  const k = new Kit(d), { W, H, S, p, m } = k, N = p.night, place = loadPlace(d.placeId); k.background = N.ground; const tall = H > W * 1.15, foot = H - S * (tall ? 0.3 : 0.22), cy = tall ? foot * 0.53 : foot * 0.55, spot = d.markers[0] ?? d.spot, lampC = N.lights[2], cream = N.lights[0];
  const F = flat(clampView(d.view, place, W, H, cy / H), S, W / 2, cy), page: Box = { x0: -6, y0: -6, x1: W + 6, y1: H + 6 }, world = F.world({ ...page, y1: H + 60 }), at = localFrame(place).fwd, [sx, sy] = at(spot), reach = Math.hypot(Math.max(Math.abs(world.x0 - sx), Math.abs(world.x1 - sx)), Math.max(Math.abs(world.y0 - sy), Math.abs(world.y1 - sy)));
  const B = buildingsNear(spot, Math.min(reach, 3000), place), home = buildingAt(B.shapes, sx, sy), [lx, ly] = F.f(sx, sy), R = S * 0.62, art: SceneNode[] = [], wet = polygons(place.water, F.f, world);
  // pavements: the lamp's pool, in flat steps
  const street = mix(N.ground, N.lights[1], 0.1); art.push(fill(new Path().rect(-20, -20, W + 40, H + 80), street)); for (const [r, a] of [[0.72, 0.05], [0.5, 0.12], [0.33, 0.22], [0.2, 0.36], [0.11, 0.56]] as const) art.push(fill(new Path().ellipse(lx, ly, R * r), mix(street, lampC, a)));
  art.push(fill(wet, N.water, { evenodd: true })); { const q = polygons(place.parks, F.f, world); art.push(fill(q, mix(N.ground, N.water, 0.45), { evenodd: true })); } void polylines; void stroke; void STREET_M;
  // every building pushed straight up the page by its height
  const up = 0.62 * F.s, est = (a: number) => (a > 900 ? 16 : a > 250 ? 11 : 7), dark = mix(N.ground, N.water, 0.15), roofBase = mix(N.ground, N.lights[1], 0.2);
  const list = B.shapes.map((s, i) => { const b = bounds(s[0]), a = Math.abs(ringArea(s[0])); return { s, i, b, h: Math.min(420, B.heights[i] || est(a)) }; }).filter(q => q.b[2] > world.x0 && q.b[0] < world.x1 && q.b[3] > world.y0 && q.b[1] < world.y1).sort((a, b) => b.b[1] - a.b[1]);
  for (const { s, i, b, h } of list) {
    const lift = h * up, lit = i === home, bx = F.f((b[0] + b[2]) / 2, (b[1] + b[3]) / 2), near = Math.max(0, 1 - Math.hypot(bx[0] - lx, bx[1] - ly) / R) ** 1.7;
    const warm = new Path(), cool = new Path(), side = new Path(); for (const r of s) for (let j = 0; j < r.length; j += 2) { const n = (j + 2) % r.length, a = F.f(r[j], r[j + 1]), c = F.f(r[n], r[n + 1]); const ccw = ringArea(r) > 0, dx = c[0] - a[0], dy = c[1] - a[1]; let nx = dy, ny = -dx; if (ccw) { nx = -dy; ny = dx; } const L = Math.hypot(nx, ny) || 1; if (ny / L < 0.02 && !lit) { if (ny / L < -0.02) continue; } const facing = ((lx - (a[0] + c[0]) / 2) * nx + (ly - (a[1] + c[1]) / 2) * ny) / (L * (Math.hypot(lx - a[0], ly - a[1]) || 1)), q = facing > 0.25 ? warm : Math.abs(nx / L) > 0.55 ? side : cool; q.poly([a[0], a[1], c[0], c[1], c[0], c[1] - lift, a[0], a[1] - lift]); }
    const seam = k.lw(0.1, 0.09), wall = (q: Path, col: string) => { if (!q.empty) art.push({ k: 'path', path: q, fill: col, stroke: col, w: seam }); };
    if (lit) { wall(cool, mix(lampC, N.ground, 0.12)); wall(side, mix(lampC, N.ground, 0.3)); wall(warm, mix(lampC, N.ground, 0.2)); } else { wall(side, mix(dark, lampC, near * 0.16)); wall(cool, mix(mix(dark, N.lights[1], 0.07), lampC, near * 0.22)); wall(warm, mix(mix(dark, N.lights[1], 0.09), lampC, 0.05 + near * 0.72)); }
    const roof = new Path(); for (const r of s) addRing(roof, r, (x, y) => { const q = F.f(x, y); return [q[0], q[1] - lift]; }, true); const rc = lit ? mix(lampC, cream, 0.42) : mix(mix(roofBase, N.lights[1], ((i * 7919) % 11) / 90), lampC, near * 0.2); art.push(fill(roof, rc, { evenodd: true }), stroke(roof, lit ? cream : mix(rc, N.lights[1], 0.2), k.lw(lit ? 0.3 : 0.12)));
  }
  k.push(group(art, new Path().rect(-8, -8, W + 16, foot + 8))); k.push(fill(new Path().rect(-8, foot, W + 16, H - foot + 8), N.ground)); const ink = readable(N.ground, cream, '#ffffff'), soft = readable(N.ground, mix(cream, N.ground, 0.35), cream);
  k.markers(q => { const f = F.f(...at(q)); return d.markers.indexOf(q as never) === 0 ? null : f; }, { halo: N.ground, ink: cream, accent: lampC, area: { x0: 0, y0: 0, x1: W, y1: foot } });
  k.foot({ x: m, w: W - 2 * m, y: H - m * 0.72, rows: [k.words(d.subtitle, d.inscription), k.words(fmtDate(d.date), k.coords(spot))], ink, titleInk: lampC, soft, credits: ['osm'], h: H - foot - m * 1.5 - k.bs(4.4) * 2.8, max: S * 0.15, maxLines: 2, mm: 4.4 });
  k.notes.push(`${list.length.toLocaleString('en-US')} buildings; heights are drawn where the map records them and estimated elsewhere`); return k.scene('Lamplight', { view: F.view, origin: place, metresPerMm: 1 / F.s, sourceToleranceM: place.tolerance });
}
