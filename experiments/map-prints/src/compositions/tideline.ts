import { loadPlace } from '../data/places';
import { localFrame } from '../engine/geo';
import { shoreField } from '../engine/field';
import { mix, readable } from '../engine/color';
import type { Design, RouteInput } from './design';
import { ringArea } from '../engine/graph';
import { clampView, featureBox, fill, flat, fmtDate, group, Kit, Path, polygons, polylines, stroke, type Box } from './kit';
import { bands, blur, routeLine } from './terrainkit';

/** The coast with the sea as the subject. The steps in the water count distance from the shore; they are decoration, not depth. */
export function tideline(d: Design, route: RouteInput | null = null) {
  const k = new Kit(d), { W, H, S, p, m } = k, place = loadPlace(d.placeId); k.background = p.sea[4]; const F = flat(clampView(d.view, place, W, H), S, W / 2, H / 2), page: Box = { x0: -6, y0: -6, x1: W + 6, y1: H + 6 }, world = F.world(page), at = localFrame(place).fwd;
  const keep = place.water.filter(w => { const b = featureBox(w); return (b.x1 - b.x0) * (b.y1 - b.y0) * F.s * F.s > (3.2 * k.k) ** 2; }).map(w => w.filter((r, i) => !i || Math.abs(ringArea(r)) * F.s * F.s > (1 * k.k) ** 2)), sea = polygons(keep, F.f, world), f = blur(shoreField(sea, page, Math.max(0.42 * k.k, 0.36)), 2), steps = [0, 1.6, 4.2, 8.2, 14, 22, 33, 48, 68].map(v => k.lw(v)), top = p.sea[4], tint = (i: number) => { const t = Math.min(1, i / 7) * (p.sea.length - 1), a = Math.floor(t); return a >= p.sea.length - 1 ? top : mix(p.sea[a], p.sea[a + 1], t - a); };
  k.push(fill(sea, tint(0), { evenodd: true })); bands(f, steps.slice(1), 10).forEach((q, i) => { if (!q.empty) k.push(fill(q, tint(i + 1), { evenodd: true })); });
  // land: plain paper, a wet edge, then the streets as if raked in sand
  const land = new Path().rect(-8, -8, W + 16, H + 16).add(sea), sand = mix(p.paper, p.pop, 0.42), mpm = 1 / F.s; k.push(fill(land, p.paper, { evenodd: true })); k.push(group([fill(polygons(place.parks, F.f, world), mix(p.paper, p.park, 0.45), { evenodd: true })], new Path().rect(-8, -8, W + 16, H + 16)));
  const line = (cs: number[]) => { const q = new Path(); for (const c of cs) { q.add(polylines(place.streets[c], F.f, world)); } return q; }, // smaller streets drop out one class at a time as the picture takes in more ground
    thin = Math.min(1, 20 / mpm); if (mpm < 32) k.push(stroke(line([5, 4]), sand, k.lw(0.34 * thin))); if (mpm < 45) k.push(stroke(line([3]), mix(sand, p.ink, 0.12), k.lw(0.6 * thin))); if (mpm < 60) k.push(stroke(line([2, 1, 0]), mix(sand, p.ink, 0.2), k.lw(1.1 * thin)));
  { const coast = polygons(keep.filter(w => { const b = featureBox(w); return (b.x1 - b.x0) * F.s > 14 * k.k; }), F.f, world); k.push(stroke(coast, mix(p.paper, p.pop, 0.75), k.lw(mpm < 22 ? 0.5 : 0.36))); }
  if (route && d.showRoute) k.push(...routeLine(k, route, place, F, p.paper, p.accent, 1.6));
  // words go where the water is deepest in tint: try each corner at four widths, and keep the widest that stays clear of land
  const em = k.bs(4.6), rows = [k.words(d.subtitle), k.words(d.inscription, fmtDate(d.date)), k.coords(d.spot)].filter(Boolean), lh = em * 1.42, calm = k.lw(9), open = (x: number, y: number, w: number, h: number) => { let s = 0, n = 0; for (let a = 0; a <= 24; a++) for (let b = 0; b <= 24; b++) { const X = Math.round((x + (w * a) / 24 - f.x0) / f.cell), Y = Math.round((y + (h * b) / 24 - f.y0) / f.cell); if (X >= 0 && Y >= 0 && X < f.nx && Y < f.ny) { n++; s += f.z[Y * f.nx + X] > calm ? 1 : 0; } } return n ? s / n : 0; };
  const widths = [Math.min(W - 2 * m, S * 0.9), S * 0.62, S * 0.5, S * 0.4], tries = widths.flatMap((tw, wi) => { const opt = { anchor: 'bottom' as const, max: S * 0.125, maxLines: 4 }, t = k.titleBlock(d.title, p.paper, 0, 0, tw, S * 0.44, opt, []), th = t.bottom - t.top, h = th + rows.length * lh + k.creditHeight(['osm'], tw) + em * 1.2 + S * 0.01, lines = t.lines; return [{ x: m, y: H - m * 0.72 - h, al: 'left' as const }, { x: W - m - tw, y: m * 0.95, al: 'right' as const }, { x: W - m - tw, y: H - m * 0.72 - h, al: 'right' as const }, { x: m, y: m * 0.95, al: 'left' as const }].map((q, i) => ({ ...q, tw, th, h, s: open(q.x, q.y, tw, h), v: t.em * lines ** 0.35 - i * 0.02 - wi * 0.01 })); });
  const clear = tries.filter(t => t.s > 0.985).sort((a, b) => b.v - a.v)[0], use = clear ?? tries.filter(t => t.tw <= S * 0.62).reduce((a, b) => (b.s > a.s ? b : a)), mark = { halo: p.paper, ink: p.ink, accent: p.accent, core: p.accent };
  if (!clear) { const pad = m * 0.6, L = use.al === 'left', T = use.y < H / 3; k.push(fill(new Path().rect(L ? -8 : use.x - pad, T ? -8 : use.y - pad, use.tw + pad + m + 8, use.h + pad + (T ? use.y : m * 0.72) + 8), p.sea[4])); }
  k.markers(q => F.f(...at(q)), { ...mark, scale: 0.9, labelInk: p.ink }); const on = readable(p.sea[4], p.paper, '#ffffff'); k.foot({ x: use.x, w: use.tw, y: use.y + use.h, rows, ink: on, soft: on, credits: ['osm'], h: S * 0.44, max: S * 0.125, maxLines: 4, mm: 4.6, align: use.al });
  k.notes.push('The steps in the water follow the shore. They do not show depth.'); return k.scene('Tideline', { view: F.view, origin: place, metresPerMm: mpm, sourceToleranceM: place.tolerance });
}
