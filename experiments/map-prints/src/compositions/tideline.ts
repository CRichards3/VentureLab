import { loadPlace } from '../data/places';
import { localFrame } from '../engine/geo';
import { shoreField } from '../engine/field';
import { mix, readable } from '../engine/color';
import type { Design, RouteInput } from './design';
import { clampView, fill, flat, fmtDate, group, Kit, Path, polygons, polylines, stroke, type Box } from './kit';
import { bands, blur, routeLine } from './terrainkit';

/** The coast with the sea as the subject. The steps in the water count distance from the shore; they are decoration, not depth. */
export function tideline(d: Design, route: RouteInput | null = null) {
  const k = new Kit(d), { W, H, S, p, m } = k, place = loadPlace(d.placeId); k.background = p.sea[4]; const F = flat(clampView(d.view, place, W, H), S, W / 2, H / 2), page: Box = { x0: -6, y0: -6, x1: W + 6, y1: H + 6 }, world = F.world(page), at = localFrame(place).fwd;
  const sea = polygons(place.water, F.f, world), f = blur(shoreField(sea, page, Math.max(0.42 * k.k, 0.36)), 2), steps = [0, 1.6, 4.2, 8.2, 14, 22, 33, 48, 68].map(v => k.lw(v)), top = p.sea[4], tint = (i: number) => { const t = Math.min(1, i / 7) * (p.sea.length - 1), a = Math.floor(t); return a >= p.sea.length - 1 ? top : mix(p.sea[a], p.sea[a + 1], t - a); };
  k.push(fill(sea, tint(0), { evenodd: true })); bands(f, steps.slice(1), 10).forEach((q, i) => { if (!q.empty) k.push(fill(q, tint(i + 1), { evenodd: true })); });
  // land: plain paper, a wet edge, then the streets as if raked in sand
  const land = new Path().rect(-8, -8, W + 16, H + 16).add(sea), sand = mix(p.paper, p.pop, 0.42), mpm = 1 / F.s; k.push(fill(land, p.paper, { evenodd: true })); k.push(group([fill(polygons(place.parks, F.f, world), mix(p.paper, p.park, 0.45), { evenodd: true })], new Path().rect(-8, -8, W + 16, H + 16)));
  const line = (cs: number[]) => { const q = new Path(); for (const c of cs) { q.add(polylines(place.streets[c], F.f, world)); } return q; }, fine = mpm < 22; if (fine) k.push(stroke(line([5, 4]), sand, k.lw(0.34)), stroke(line([3]), mix(sand, p.ink, 0.12), k.lw(0.6))); else k.push(stroke(line(mpm < 90 ? [3, 4] : [3]), sand, k.lw(0.22))); k.push(stroke(line([2, 1, 0]), mix(sand, p.ink, 0.2), k.lw(fine ? 1.1 : 0.55)));
  k.push(stroke(sea, mix(p.paper, p.pop, 0.75), k.lw(0.5)));
  if (route && d.showRoute) k.push(...routeLine(k, route, place, F, p.paper, p.accent, 1.6));
  // words go where the water is widest: try the four corners
  const tw = S * 0.62, em = k.bs(4.6), probeRows = [k.words(d.subtitle), k.words(d.inscription, fmtDate(d.date)), k.coords(d.spot)].filter(Boolean), th = S * 0.25, lh = em * 1.42, creditH = k.creditHeight(['osm'], tw), hBlock = th + probeRows.length * lh + creditH + em * 0.9;
  const wetShare = (x: number, y: number, w: number, h: number) => { let s = 0, n = 0; for (let a = 0; a <= 16; a++) for (let b = 0; b <= 16; b++) { const X = Math.round((x + (w * a) / 16 - f.x0) / f.cell), Y = Math.round((y + (h * b) / 16 - f.y0) / f.cell); if (X >= 0 && Y >= 0 && X < f.nx && Y < f.ny) { n++; s += f.z[Y * f.nx + X] > k.lw(2) ? 1 : 0; } } return n ? s / n : 0; };
  const spots = [{ x: m, y: H - m * 0.72 - hBlock, al: 'left' as const }, { x: W - m - tw, y: H - m * 0.72 - hBlock, al: 'right' as const }, { x: m, y: m, al: 'left' as const }, { x: W - m - tw, y: m, al: 'right' as const }].map((q, i) => ({ ...q, s: wetShare(q.x, q.y, tw, hBlock) - i * 0.03 })), use = spots.reduce((a, b) => (b.s > a.s ? b : a));
  const seaMid = tint(5), ink = readable(seaMid, p.paper, p.ink, '#ffffff'), mark = { halo: p.paper, ink: p.ink, accent: p.accent, core: p.accent };
  if (use.s < 0.8) { const pad = m * 0.55; k.push(fill(new Path().rect(use.al === 'left' ? -8 : use.x - pad, use.y < H / 3 ? -8 : use.y - pad, tw + pad + (use.al === 'left' ? use.x + 8 : m + 8), hBlock + pad + (use.y < H / 3 ? use.y + 8 : m * 0.72 + 8)), p.sea[4])); }
  k.markers(q => F.f(...at(q)), { ...mark, scale: 0.9, labelInk: p.ink }); const on = readable(p.sea[4], p.paper, '#ffffff'), lowInk = use.s < 0.8 ? on : ink; k.foot({ x: use.x, w: tw, y: use.y + hBlock, rows: probeRows, ink: lowInk, soft: lowInk, credits: ['osm'], h: th, max: S * 0.13, maxLines: 3, mm: 4.6, align: use.al });
  k.notes.push('The steps in the water follow the shore. They do not show depth.'); return k.scene('Tideline', { view: F.view, origin: place, metresPerMm: mpm, sourceToleranceM: place.tolerance });
}
