import { loadLake } from '../data/lakes';
import { terrainNear } from '../data/terrain';
import { localFrame, type LL } from '../engine/geo';
import { shoreField } from '../engine/field';
import { best, mix, readable } from '../engine/color';
import { terrainCredit, type Credit } from '../engine/credits';
import type { SceneNode } from '../engine/scene';
import type { Design } from './design';
import { fill, flat, fmtDate, group, Kit, Path, polygons, polylines, stroke, type Box } from './kit';
import { bands, blur, downhill, pageGrid } from './terrainkit';

export const LAKE_LOOKS = [
  { id: 'flat', name: 'Flat', line: 'One solid colour, islands left as paper' }, { id: 'lined', name: 'Water lines', line: 'Lines that follow the shore, thinning towards the middle' },
  { id: 'steps', name: 'Steps', line: 'Tints stepping out from the shore' }, { id: 'knockout', name: 'Knocked out', line: 'The lake left bare in a dark sheet, hills in faint strokes' }, { id: 'hills', name: 'Hills', line: 'A close view, with the slopes in pen strokes' },
];
/** One lake, whole, with every cove and island. The lines and tints in the water count distance from the shore. They are decoration, not depth. */
export function ripple(d: Design) {
  const k = new Kit(d), { W, H, S, p, m } = k, lake = loadLake(d.lakeId), look = LAKE_LOOKS.some(l => l.id === d.variant) ? d.variant : 'flat', out = look === 'knockout', tall = H > W * 1.15;
  const ground = out ? p.lake : p.paper, ink = out ? best(ground, p.paper, '#ffffff') : p.ink, water = out ? p.paper : p.lake; k.background = ground;
  const close = look === 'hills', textH = tall ? S * 0.27 : S * 0.22, area: Box = { x0: m * 1.15, x1: W - m * 1.15, y0: m * (tall ? 1.35 : 1.1), y1: H - textH - m * 0.5 }, py = close ? (H - textH) / 2 : (area.y0 + area.y1) / 2;
  const fit = Math.max((2 * lake.hx) / (area.x1 - area.x0), (2 * lake.hy) / (area.y1 - area.y0)) * S, span = d.lview.span || (close ? Math.min(fit, 9000) : fit), room = (span / S) * 0.5;
  const v = { cx: Math.max(-lake.hx, Math.min(lake.hx, d.lview.cx)), cy: Math.max(-lake.hy, Math.min(lake.hy, d.lview.cy)), span }, F = flat(v, S, W / 2, py), page: Box = { x0: -6, y0: -6, x1: W + 6, y1: H + 6 }, world = F.world(page); void room;
  const shape = polygons([lake.shape], F.f, world), rest = polygons(lake.others, F.f, world), art: SceneNode[] = [], credits: Credit[] = ['osm'], at = (q: LL): [number, number] => F.f(...localFrame(lake).fwd(q));
  const fld = shoreField(shape, page, Math.max(0.34 * k.k, 0.3)), soft = blur(fld, 1), foot = H - textH;
  const others = mix(ground, water, out ? 0.55 : close ? 1 : 0.32);
  // the hills, where this look has them
  if (out || close) {
    const mm = span / S, reach = (Math.hypot(W + 12, H + 12) / 2) * mm, c = localFrame(lake).inv(...F.inv(W / 2, H / 2)), t = terrainNear(c, reach), T = localFrame(t).fwd(lake), G = { ...F, inv: (x: number, y: number): [number, number] => { const [a, b] = F.inv(x, y); return [a + T[0], b + T[1]]; } };
    const g = blur(pageGrid(t, G as typeof F, page, Math.max(0.8 * k.k, 0.62)), 2), clear = k.lw(1.1), wet = shoreField(rest, page, 0.8), read = (f: typeof fld, x: number, y: number) => f.z[Math.max(0, Math.min(f.ny - 1, Math.round((y - f.y0) / f.cell))) * f.nx + Math.max(0, Math.min(f.nx - 1, Math.round((x - f.x0) / f.cell)))];
    const { ink: strokes } = downhill(k, g, page, mm, (x, y) => read(fld, x, y) > -clear || read(wet, x, y) > -clear * 0.5 || y > foot - m * 0.3, { levels: out ? 26 : 30, space: out ? 0.95 : 0.86, weight: out ? 0.75 : 1.15 }); art.push(fill(strokes, out ? mix(ground, p.paper, 0.3) : mix(p.ink, p.paper, 0.12))); credits.unshift(terrainCredit(t.sources));
  }
  const fade = (n: SceneNode[]) => group(n, new Path().rect(-8, -8, W + 16, foot - m * 0.1 + 8));
  if (!rest.empty) art.push(fill(rest, others, { evenodd: true }));
  if (look === 'flat' || close) { const roads = new Path(); lake.roads.slice(0, 4).forEach(r => roads.add(polylines(r, F.f, world))); if (!roads.empty) art.push(stroke(roads, mix(ground, p.ink, close ? 0.5 : 0.17), k.lw(close ? 0.5 : 0.24))); }
  const [echo, echo2] = bands(soft, [-k.lw(1.15), -k.lw(2.5)], 8);
  if (look === 'lined') {
    const ds: number[] = []; let x = k.lw(0.55), gap = k.lw(0.62), max = 0; for (const z of fld.z) if (z > max) max = z; while (x < max && ds.length < 60) { ds.push(x); x += gap; gap = Math.min(gap * 1.085, k.lw(3.4)); }
    art.push(fill(shape, mix(ground, water, 0.1), { evenodd: true })); bands(soft, ds, 8).forEach((q, i) => art.push(stroke(q, mix(water, ground, Math.min(0.42, i * 0.022)), k.lw(Math.max(0.13, 0.42 - i * 0.017))))); art.push(stroke(shape, water, k.lw(0.62)));
  } else if (look === 'steps') {
    art.push(fill(shape, p.sea[0], { evenodd: true })); bands(soft, [1.5, 4.2, 8.4, 14.5].map(v => k.lw(v)), 8).forEach((q, i) => art.push(fill(q, p.sea[i + 1], { evenodd: true }))); art.push(stroke(shape, p.sea[4], k.lw(0.3)));
  } else { art.push(stroke(echo, mix(ground, water, out ? 0.7 : 0.55), k.lw(0.24))); if (look === 'flat') art.push(stroke(echo2, mix(ground, water, 0.3), k.lw(0.18))); art.push(fill(shape, water, { evenodd: true })); }
  k.push(fade(art)); const hot = best(water, p.accent, p.paper), halo = ground;
  k.markers(at, { halo, ink, accent: best(halo, p.accent, ink), core: ground, labelInk: ink, area: { x0: 0, y0: 0, x1: W, y1: foot }, scale: tall ? 0.95 : 1 }); void hot;
  // words: the headline large, the lake and the people quietly beneath it
  const line = k.lw(0.3), quiet = readable(ground, mix(ink, ground, 0.25), ink), name = d.subtitle || lake.name;
  k.push(stroke(new Path().moveTo(m, foot).lineTo(W - m, foot), mix(ink, ground, 0.25), line, { cap: 'butt' }));
  if (tall) k.foot({ x: m, w: W - 2 * m, y: H - m * 0.72, rows: [name, k.words(d.inscription, fmtDate(d.date), k.coords(d.spot))], ink, soft: quiet, credits, h: textH - m * 2.2 - k.bs(4.8) * 2.3, max: S * 0.13, mm: 4.8 });
  else { const cw = W * 0.4; k.credit(credits, quiet, m, H - m * 0.72); const base = H - m * 0.72 - k.creditHeight(credits) - m * 0.42, t = k.titleBlock(d.title, ink, m, base, W - 2 * m - cw - m, base - foot - m * 0.55, { anchor: 'bottom', max: S * 0.115, maxLines: 2 }); const rows = [name, k.words(d.inscription, fmtDate(d.date)), k.coords(d.spot)].filter(Boolean); rows.forEach((r, i) => k.body(r, ink, W - m, base - (rows.length - 1 - i) * k.bs(4.6) * 1.42, 4.6, { align: 'right', width: cw, font: i ? k.t.figures : k.t.body })); void t; }
  k.notes.push('Lines and tints in the water follow the shore. They do not show depth.'); return k.scene('Lake', { view: F.view, origin: lake, metresPerMm: span / S, sourceToleranceM: Math.max(3, lake.hx / 3000) });
}
