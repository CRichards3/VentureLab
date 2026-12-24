import { loadTerrain } from '../data/terrain';
import { contrast, mix, readable } from '../engine/color';
import { terrainCredit, type Credit } from '../engine/credits';
import type { Design, RouteInput } from './design';
import { resampleLocal } from '../engine/track';
import { clampView, fill, flat, fmtDate, fmtInt, Kit, Path, polygons, polylines, stroke } from './kit';
import { blur, downhill, pageGrid, routeLine, routeOnTerrain } from './terrainkit';
import { localFrame } from '../engine/geo';

/** Nineteenth-century relief: short strokes running straight downhill, fatter where it is steeper, thinner where the light falls. */
export function hachure(d: Design, route: RouteInput | null) {
  const k = new Kit(d), { W, H, S, p, m } = k, t = loadTerrain(d.terrainId), R = route && d.showRoute && routeOnTerrain(t, route) ? route : null;
  const F = flat(clampView(d.tview, t, W, H, 0.46), S, W / 2, H * 0.46), area = { x0: -6, y0: -6, x1: W + 6, y1: H + 6 }, g = blur(pageGrid(t, F, area, Math.max(0.8 * k.k, 0.62)), 2);
  // keep-out mask: route halo
  const maskC = k.lw(1.6), mask = new Set<number>(), key = (x: number, y: number) => Math.floor((x + 50) / maskC) * 4096 + Math.floor((y + 50) / maskC);
  if (R) for (const q of resampleLocal(R.track, t, 2400)) { const [x, y] = F.f(q.x, q.y); mask.add(key(x, y)); }
  const near = (x: number, y: number) => R !== null && (mask.has(key(x, y)) || mask.has(key(x + maskC * 0.7, y)) || mask.has(key(x - maskC * 0.7, y)) || mask.has(key(x, y + maskC * 0.7)) || mask.has(key(x, y - maskC * 0.7)));
  const { ink, count, step } = downhill(k, g, area, 1 / F.s, near);
  const world = F.world(area), art = [fill(ink, p.ink)] as any[]; const st = polylines(t.streams, F.f, world); if (!st.empty) art.push(stroke(st, p.paper, k.lw(0.9)), stroke(st, mix(p.ink, p.water, 0.45), k.lw(0.26)));
  const lake = polygons(t.water, F.f, world); if (!lake.empty) art.push(fill(lake, p.water, { evenodd: true }), stroke(lake, p.ink, k.lw(0.3)));
  const score = (c: string) => Math.min(contrast(c, p.paper), contrast(c, p.ink)), routeC = score(p.accent) >= 2 ? p.accent : score(p.pop) >= score(p.accent) ? p.pop : p.accent;
  if (R) art.push(...routeLine(k, R, t, F, p.paper, routeC, 1.8)); k.push(...art);
  // cartouche: a bite out of the sheet, bottom left, or top left when the route runs under it
  const tw = S * 0.6, rows = [[d.subtitle, fmtDate(d.date)].filter(Boolean).join('   '), d.inscription || k.coords(t)].filter(Boolean), em = k.bs(4.4), probe = k.titleBlock(d.title, p.ink, m, 0, tw - m * 1.6, S * 0.2, { max: S * 0.13, maxLines: 2, bias: 1.7 }, []), ph = m * 0.8 + probe.bottom + rows.length * em * 1.45 + em * 0.35 + m * 0.4 + k.bs(2.1) * 2.6 + m * 0.35;
  const under = (a: number, b: number) => (R ? resampleLocal(R.track, t, 400).filter(q => { const [x, y] = F.f(q.x, q.y), g = k.lw(5); return x < tw + g && y > a - g && y < b + g; }).length : 0); const up = under(H - ph, H) > under(0, ph), y0 = up ? 0 : H - ph, e = up ? ph : y0, far = up ? -8 : H + 8, s1 = up ? -1 : 1;
  k.push(fill(new Path().rect(-8, up ? -8 : y0, tw + 8, ph + 8), p.paper), stroke(new Path().moveTo(-8, e).lineTo(tw, e).lineTo(tw, far), p.ink, k.lw(0.5), { cap: 'butt' }), stroke(new Path().moveTo(-8, e + s1 * k.lw(1.3)).lineTo(tw - k.lw(1.3), e + s1 * k.lw(1.3)).lineTo(tw - k.lw(1.3), far), p.ink, k.lw(0.18), { cap: 'butt' })); let y = k.titleBlock(d.title, p.ink, m, y0 + m * 0.8, tw - m * 1.6, S * 0.2, { max: S * 0.13, maxLines: 2, bias: 1.7 }).bottom;
  rows.forEach((r, i) => { y += em * (i ? 1.4 : 1.75); k.body(r, p.ink, m, y, 4.4, { width: tw - m * 1.6 }); });
  const src: Credit[] = [terrainCredit(t.sources), 'osm']; if (R) src.push(R.sample ? 'sample' : 'gpx'); k.credit(src, readable(p.paper, mix(p.ink, p.paper, 0.2), p.ink), m, y0 + ph - m * 0.42, { width: tw - m * 1.6 });
  k.notes.push(`${fmtInt(count)} strokes drawn downhill, ${step} m apart`); return k.scene('Hachure', { view: F.view, origin: t, metresPerMm: 1 / F.s, sourceToleranceM: 16 });
}
