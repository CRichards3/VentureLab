import { best, mix, ramp, readable, shade } from '../engine/color';
import { at, clock, resampleLocal, splits, unitMetres } from '../engine/track';
import type { Design, RouteInput } from './design';
import { paceScale, wallRamp } from './curtain';
import { fill, fmtDate, fmtInt, Kit, Path, stroke } from './kit';

/** The route cut at every split and laid out as specimens, all at one scale, north up. */
export function kilometres(d: Design, route: RouteInput) {
  const k = new Kit(d), { W, H, S, p, m } = k, t = route.track; k.background = p.ink; const U = unitMetres(d.unit), all = splits(t, d.unit);
  // a short tail (the .2 of a marathon) joins the last full tile instead of sitting alone on a row
  if (all.length > 3 && all[all.length - 1].dist < U * 0.5) { const b = all.pop()!, a = all[all.length - 1], dist = a.dist + b.dist, seconds = a.seconds !== undefined && b.seconds !== undefined ? a.seconds + b.seconds : undefined; all[all.length - 1] = { ...a, to: b.to, dist, seconds, pace: seconds !== undefined ? seconds / (dist / U) : undefined, gain: a.gain + b.gain, loss: a.loss + b.loss }; }
  // a 100-mile ride would need 160 cells: group so there are never more than 60
  const per = Math.ceil(all.length / 60), cells = Array.from({ length: Math.ceil(all.length / per) }, (_, i) => { const g = all.slice(i * per, i * per + per); const dist = g.reduce((a, q) => a + q.dist, 0), secs = g.every(q => q.seconds !== undefined) ? g.reduce((a, q) => a + q.seconds!, 0) : undefined; return { ...g[g.length - 1], from: g[0].from, to: g[g.length - 1].to, dist, seconds: secs, pace: secs !== undefined ? secs / (dist / U) : undefined, gain: g.reduce((a, q) => a + q.gain, 0), loss: g.reduce((a, q) => a + q.loss, 0), full: g.length === per && g[g.length - 1].full }; });
  const ps = paceScale(cells), cols = wallRamp(k), N = cells.length;
  // title block takes whole rows at the top; choose the column count whose last row is fullest and whose cells are closest to square
  const titleH = H > W * 1.15 ? H * 0.235 : S * 0.27, foot = m * 1.0, gh = H - titleH - foot; let bestC = 1, bs = Infinity;
  for (let c = 1; c <= 10; c++) { const r = Math.ceil(N / c), cw = W / c, ch = gh / r, sc = Math.abs(Math.log(cw / ch)) * 1.0 + ((r * c - N) / N) * 1.6; if (sc < bs) { bs = sc; bestC = c; } }
  const C = bestC, Rr = Math.ceil(N / C), cw = W / C, ch = gh / Rr, cap = Math.min(cw, ch);
  const pieces = cells.map(q => { const c0 = { lat: at(t, t.lat, (q.from + q.to) / 2), lon: at(t, t.lon, (q.from + q.to) / 2) }; const s = resampleLocal(t, c0, 60, q.from, q.to); const xs = s.map(v => v.x), ys = s.map(v => v.y); return { s, cx: (Math.min(...xs) + Math.max(...xs)) / 2, cy: (Math.min(...ys) + Math.max(...ys)) / 2, w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }; });
  const scale = Math.min(...pieces.map(q => Math.min((cw * 0.7) / Math.max(q.w, 1), (ch * 0.56) / Math.max(q.h, 1))));
  cells.forEach((q, i) => {
    const x = (i % C) * cw, y = titleH + Math.floor(i / C) * ch, v = ps && q.pace !== undefined ? ps.of(q.pace) : t.hasEle ? (at(t, t.ele, (q.from + q.to) / 2) - t.min) / Math.max(1, t.max - t.min) : 0.6;
    const bg = ramp(cols, v), on = best(bg, p.ink, p.paper), L = i % C === 0 ? 8 : 0, R = i % C === C - 1 ? 8 : 0;
    k.push(fill(new Path().rect(x - L, y, cw + L + R + 0.02, ch + 0.02), bg));
    const g = pieces[i], X = x + cw / 2, Y = y + ch * 0.45, line = new Path(); g.s.forEach((s, j) => { const a = X + (s.x - g.cx) * scale, b = Y - (s.y - g.cy) * scale; if (j) line.lineTo(a, b); else line.moveTo(a, b); });
    // same line, three weights of climb: flat is thin, a wall is fat
    const steep = Math.min(1, q.gain / Math.max(1, q.dist) / 0.055); k.push(stroke(line, on, k.lw(0.9 + steep * 3.2)));
    const e = g.s[0]; k.push(fill(new Path().ellipse(X + (e.x - g.cx) * scale, Y - (e.y - g.cy) * scale, k.lw(1.15 + steep * 1.7)), on), fill(new Path().ellipse(X + (e.x - g.cx) * scale, Y - (e.y - g.cy) * scale, k.lw(0.55 + steep * 0.9)), bg));
    const pad = cap * 0.085, mm = Math.min(3.6, (cap / k.k) * 0.088); k.body(i === N - 1 && q.to < t.length + 1 && q.to % U > 1 && q.to % U < U - 1 ? (q.to / U).toFixed(1) : String(q.index), on, x + pad, y + ch - pad, mm * 1.25, { font: k.t.strong }); if (q.seconds !== undefined) k.body(clock(q.full ? q.pace! : q.seconds), on, x + cw - pad, y + ch - pad, mm, { align: 'right', font: k.t.figures });
  });
  for (let i = N; i < C * Rr; i++) { const x = (i % C) * cw, y = titleH + Math.floor(i / C) * ch; k.push(fill(new Path().rect(x, y, cw + (i % C === C - 1 ? 8 : 0.02), ch + 0.02), shade(p.ink, 0.82))); }
  const on = readable(p.ink, p.paper, '#ffffff'); const figs = [`${(t.length / U).toFixed(1)} ${d.unit}`, t.seconds ? clock(t.seconds, true) : '', t.hasEle ? `${d.unit === 'km' ? fmtInt(t.gain) + ' m' : fmtInt(t.gain * 3.28084) + ' ft'} up` : ''].filter(Boolean).join('   ');
  const em = k.bs(4.8), y0 = m * 0.95 + em * 0.7; k.body([d.subtitle, fmtDate(d.date)].filter(Boolean).join('   '), on, m, y0, 4.8, { width: W * 0.5 }); k.body(figs, p.pop, W - m, y0, 4.8, { align: 'right', font: k.t.strong, width: W * 0.38 });
  k.titleBlock(d.title, on, m, titleH - m * 0.6, W - 2 * m, titleH - m * 1.1 - y0, { anchor: 'bottom', max: S * 0.3, maxLines: 2 });
  const legend = `One tile per ${per > 1 ? `${per} ` : ''}${d.unit}, one scale, north up. ${ps ? `Colour is pace, ${clock(ps.fast)} to ${clock(ps.slow)}. ` : ''}${t.hasEle ? 'Fatter line, steeper climb.' : ''}`;
  const lo = mix(on, p.ink, 0.12); k.credit([route.sample ? 'sample' : 'gpx'], lo, W - m, H - foot * 0.4, { align: 'right', width: W * 0.42 }); k.wrapBody(legend, 2.6, W * 0.46).slice(0, 3).forEach((l, i, a) => k.body(l, lo, m, H - foot * 0.4 - (a.length - 1 - i) * k.bs(2.6) * 1.25, 2.6));
  k.notes.push(`${N} tiles in ${C} columns`); return k.scene('Kilometres', { metresPerMm: 1 / scale });
}
