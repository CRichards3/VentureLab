import { loadTerrain } from '../data/terrain';
import { localFrame } from '../engine/geo';
import { shoreField } from '../engine/field';
import { best, mix, ramp, readable } from '../engine/color';
import { terrainCredit, type Credit } from '../engine/credits';
import type { Design, RouteInput } from './design';
import { clampView, fill, flat, fmtDate, fmtInt, Kit, Path, polygons, stroke, type Box } from './kit';
import { bands, blur, pageGrid, routeLine, routeOnTerrain } from './terrainkit';

/** Contours lit from the north-west: bright and thin where they face the light, dark and thick where they turn away. After Tanaka Kitirō, 1950. */
export function relief(d: Design, route: RouteInput | null) {
  const k = new Kit(d), { W, H, S, p, m } = k, t = loadTerrain(d.terrainId), tall = H > W * 1.15, sea = t.min < 3, R = route && d.showRoute && routeOnTerrain(t, route) ? route : null, foot = H - S * (tall ? 0.27 : 0.2), cy = sea ? foot * 0.515 : foot / 2;
  const F = flat(clampView(d.tview, t, W, H, cy / H), S, W / 2, cy), page: Box = { x0: -6, y0: -6, x1: W + 6, y1: H + 6 }, cell = Math.max(0.62 * k.k, 0.5), g = blur(pageGrid(t, F, page, cell), 2), world = F.world(page), field = sea ? p.accent : ramp(p.ramp, 0); k.background = field;
  let lo = Infinity, hi = -Infinity; g.z.forEach((v, i) => { if (Math.floor(i / g.nx) * cell + g.y0 > foot && !sea) return; lo = Math.min(lo, v); hi = Math.max(hi, v); }); if (sea) lo = 0; const raw = (hi - lo) / 30, step = [5, 10, 20, 25, 40, 50, 75, 100, 125, 150, 200, 250].find(v => v >= raw) ?? 300, levels: number[] = []; for (let v = sea ? step * 0.12 : Math.ceil(lo / step) * step; v < hi; v += step) levels.push(v);
  const n = levels.length, col = (i: number) => ramp(p.ramp, ((i + 0.6) / n) ** 0.92), zs = bands(g, levels, 8), water = polygons(t.water, F.f, world), key = k.lw(0.18);
  if (sea) { // the island sits on flat colour, with two thin swell lines round it
    const shape = zs[0]; const f = blur(shoreField(shape, page, 0.6), 2); bands(f, [-k.lw(2.4), -k.lw(5.6)], 10).forEach((q, i) => k.push(stroke(q, mix(field, p.paper, 0.42 - i * 0.16), k.lw(0.34 - i * 0.08)))); k.push(fill(shape.map((x, y) => [x + k.lw(1), y + k.lw(1.5)]), mix(field, p.ink, 0.34), { evenodd: true })); }
  // each contour is cut into lit and shaded runs, in five widths by how squarely it meets the light
  const LX = -0.7071, LY = -0.7071, WB = 5; let segs = 0;
  zs.forEach((q, i) => {
    const c = col(i); k.push(fill(q, c, { evenodd: true })); const lit = Array.from({ length: WB }, () => new Path()), dark = Array.from({ length: WB }, () => new Path()); let a = 0, sx = 0, sy = 0, px = 0, py = 0, last = -99;
    const seg = (x: number, y: number) => { const dx = x - px, dy = y - py, L = Math.hypot(dx, dy); if (L < 1e-6) return; const edge = Math.min(px, x) <= page.x0 + cell || Math.max(px, x) >= page.x1 - cell || Math.min(py, y) <= page.y0 + cell || Math.max(py, y) >= page.y1 - cell; if (!edge) { const s = (-dy / L) * LX + (dx / L) * LY, sgn = s * turn, b = Math.min(WB - 1, Math.floor(Math.abs(sgn) * WB)), id = sgn > 0 ? b : -b - 1, path = (sgn > 0 ? lit : dark)[b]; if (id !== last) path.moveTo(px, py); path.lineTo(x, y); last = id; segs++; } else last = -99; px = x; py = y; };
    // which side is uphill: d3 rings run with the high ground on a fixed side; test it once
    let turn = 1; { const xy = q.xy; for (let j = 0; j + 3 < xy.length && q.ops[1] === 1; j += 2) { const mx = (xy[j] + xy[j + 2]) / 2, my = (xy[j + 1] + xy[j + 3]) / 2, dx = xy[j + 2] - xy[j], dy = xy[j + 3] - xy[j + 1], L = Math.hypot(dx, dy); if (L < 0.05) continue; const at = (x: number, y: number) => g.z[Math.max(0, Math.min(g.ny - 1, Math.round((y - g.y0) / cell))) * g.nx + Math.max(0, Math.min(g.nx - 1, Math.round((x - g.x0) / cell)))], h1 = at(mx - (dy / L) * cell * 1.5, my + (dx / L) * cell * 1.5), h2 = at(mx + (dy / L) * cell * 1.5, my - (dx / L) * cell * 1.5); if (Math.abs(h1 - h2) < 0.5) continue; turn = h1 > h2 ? -1 : 1; break; } }
    for (const o of q.ops) { if (o === 0) { sx = px = q.xy[a++]; sy = py = q.xy[a++]; last = -99; } else if (o === 1) seg(q.xy[a++], q.xy[a++]); else if (o === 3) seg(sx, sy); }
    for (let b = 0; b < WB; b++) { const w = key + k.lw(0.17 * b); if (!dark[b].empty) k.push(stroke(dark[b], mix(c, p.ramp[0], 0.34 + 0.09 * b), w)); if (!lit[b].empty) k.push(stroke(lit[b], mix(c, '#ffffff', 0.3 + 0.13 * b), w)); }
  });
  if (!water.empty && !sea) k.push(fill(water, p.water, { evenodd: true }), stroke(water, mix(p.water, p.ink, 0.35), k.lw(0.22)));
  if (R) k.push(...routeLine(k, R, t, F, p.paper, best(ramp(p.ramp, 0.5), p.accent, p.pop, p.ink), 1.5));
  k.markers(q => F.f(...localFrame(t).fwd(q)), { halo: p.paper, ink: p.ink, accent: p.accent === field ? p.ink : p.accent, core: p.paper, area: { x0: 0, y0: 0, x1: W, y1: foot } });
  const plain = sea ? field : p.paper; if (!sea) k.push(fill(new Path().rect(-8, foot, W + 16, H - foot + 8), plain)); const ink = readable(plain, sea ? p.paper : p.ink, p.ink, '#ffffff'), soft = readable(plain, mix(ink, plain, 0.2), ink), imperial = d.unit === 'mi', hiT = imperial ? `${fmtInt(t.max * 3.28084)} ft` : `${fmtInt(t.max)} m`, src: Credit[] = [terrainCredit(t.sources)]; if (t.water.length) src.push('osm'); if (R) src.push(R.sample ? 'sample' : 'gpx');
  k.foot({ x: m, w: W - 2 * m, y: H - m * 0.72, rows: [k.words(d.subtitle, fmtDate(d.date)), k.words(d.inscription, `${sea ? 'Sea level to' : 'Highest ground'} ${hiT}`)], ink, soft, credits: src, h: H - foot - m * 1.5 - k.bs(4.4) * 2.9, max: S * 0.13, maxLines: 2, mm: 4.4 });
  k.notes.push(`${n} contours, ${step} m apart, ${fmtInt(segs)} pieces lit from the north-west`); return k.scene('Lightfall', { view: F.view, origin: t, metresPerMm: 1 / F.s, sourceToleranceM: t.cell });
}
