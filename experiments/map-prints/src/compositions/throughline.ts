import { loadPlace, placeMeta, type Place } from '../data/places';
import { localFrame } from '../engine/geo';
import { contrast, luminance, mix, readable } from '../engine/color';
import { network, pushLine, type Seg } from '../engine/graph';
import type { Design, Trio } from './design';
import { featureBox, fill, fmtDate, group, hits, Kit, Path, STREET_M, stroke, type Box, type Proj } from './kit';

/** Follows a street straight on in both directions from the best stretch near a point. Returns metres, local frame. */
export function throughStreet(place: Place, sx: number, sy: number, reach: number): [number, number][] {
  const q = 4, segs: Seg[] = [], box: Box = { x0: sx - reach, x1: sx + reach, y0: sy - reach, y1: sy + reach }; place.streets.forEach((ls, c) => c && c < 5 && ls.forEach(l => { if (hits(featureBox(l), box)) pushLine(segs, Array.from(l[0], v => v * q), c); })); const n = network(segs); if (!n.x.length) return [[sx, sy - reach], [sx, sy + reach]];
  const walk = (e: number) => { const pts: [number, number][] = [], seen = new Set<number>(); for (let i = 0; i < 4000; i++) { const v = n.to[e]; pts.push([n.x[v] / q, n.y[v] / q]); if (seen.has(v) || Math.hypot(n.x[v] / q - sx, n.y[v] / q - sy) > reach) break; seen.add(v); const dx = n.x[v] - n.x[n.from[e]], dy = n.y[v] - n.y[n.from[e]], L = Math.hypot(dx, dy); let b = -1, bs = -Infinity; for (const f of n.out[v]) { if (f === (e ^ 1)) continue; const ex = n.x[n.to[f]] - n.x[v], ey = n.y[n.to[f]] - n.y[v], cos = (dx * ex + dy * ey) / (L * Math.hypot(ex, ey)); const s = cos - Math.abs(n.c[f] - n.c[e]) * 0.09; if (cos > 0.55 && s > bs) { bs = s; b = f; } } if (b < 0) break; e = b; } return pts; };
  let bestP: [number, number][] = [], bestS = -Infinity; const tried = new Set<string>();
  for (let e = 0; e < n.from.length; e += 2) {
    const ax = n.x[n.from[e]] / q - sx, ay = n.y[n.from[e]] / q - sy, bx = n.x[n.to[e]] / q - sx, by = n.y[n.to[e]] / q - sy, L = (bx - ax) ** 2 + (by - ay) ** 2, t = L ? Math.max(0, Math.min(1, -(ax * (bx - ax) + ay * (by - ay)) / L)) : 0, dd = Math.hypot(ax + (bx - ax) * t, ay + (by - ay) * t); if (dd > Math.max(90, reach * 0.12)) continue; const id = `${n.c[e]}:${Math.round((Math.atan2(by - ay, bx - ax) + 7) * 6)}:${Math.round(dd / 30)}`; if (tried.has(id)) continue; tried.add(id);
    const f = walk(e), b = walk(e ^ 1).reverse(), pts = [...b, ...f], a = pts[0], z = pts[pts.length - 1], ra = Math.hypot(a[0] - sx, a[1] - sy), rz = Math.hypot(z[0] - sx, z[1] - sy); let run = 0; for (let i = 1; i < pts.length; i++) run += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); const s = Math.min(ra, rz, reach) * 2 + (Math.hypot(z[0] - a[0], z[1] - a[1]) / Math.max(1, run)) * reach * 0.6 - dd * 4 - n.c[e] * reach * 0.03; if (s > bestS) { bestS = s; bestP = pts; }
  }
  return bestP.length > 1 ? bestP : [[sx, sy - reach], [sx, sy + reach]];
}
/** Two or three places stacked on one sheet, each turned so that one of its real streets runs straight on into the next. */
export function throughline(d: Design) {
  const k = new Kit(d), { W, H, S, p, m } = k, trio: Trio[] = (d.variant === 'two' ? d.trio.slice(0, 2) : d.trio).slice(), N = trio.length; k.background = p.paper; const tall = H > W * 1.15, vert = tall || !k.wide, foot = H - S * (tall ? 0.255 : 0.2), len = (vert ? foot : W) / N, across = vert ? W : foot, span = d.view.span || 1800;
  // bands run down the page, or across it when the sheet is turned; M maps "along, across" to the page
  const M = (a: number, c: number): [number, number] => (vert ? [c, a] : [a, c]), cols = p.trio, mpm = span / S, lineX = across * (vert ? 0.4 : 0.44), through = new Path(), spots: [number, number, string][] = []; let shift = 0; const tabs: (() => void)[] = [];
  trio.forEach((t, i) => {
    const place = loadPlace(t.placeId), s = t.spot ?? placeMeta(t.placeId).spot, [sx, sy] = localFrame(place).fwd(s), y0 = i * len, mid = y0 + len / 2, half = (len / 2) * mpm, path = throughStreet(place, sx, sy, half * 1.9);
    // where the street enters and leaves the band, measured along the chord it makes
    let near = 0, nd = Infinity; path.forEach((q, j) => { const e = Math.hypot(q[0] - sx, q[1] - sy); if (e < nd) { nd = e; near = j; } }); const at = (dir: 1 | -1) => { let j = near; while (path[j + dir] && Math.hypot(path[j][0] - sx, path[j][1] - sy) < half) j += dir; return path[j]; }, a = at(-1), b = at(1); let ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    if (vert ? Math.sin(ang) > 0.02 : Math.cos(ang) < 0) ang += Math.PI; // keep north in the upper half where possible
    const c = Math.cos(ang), sn = Math.sin(ang), rot = (x: number, y: number): [number, number] => [((x - sx) * c + (y - sy) * sn) / mpm, ((x - sx) * -sn + (y - sy) * c) / mpm]; let line = path.map(q => rot(q[0], q[1])); if (line[0][0] > line[line.length - 1][0]) line.reverse();
    const crossAt = (u: number) => { for (let j = 1; j < line.length; j++) if (line[j - 1][0] <= u && line[j][0] >= u) { const f = (u - line[j - 1][0]) / (line[j][0] - line[j - 1][0] || 1); return line[j - 1][1] + (line[j][1] - line[j - 1][1]) * f; } return u < 0 ? line[0][1] : line[line.length - 1][1]; };
    const sign = vert ? 1 : -1, u0 = i ? -len / 2 : -len / 2 - 8, u1 = i === N - 1 ? len / 2 + 8 : len / 2, enter = crossAt(-len / 2) * sign, leave = crossAt(len / 2) * sign; if (!i) shift = lineX - (enter + leave) / 2; else shift -= enter; const off = shift; const f: Proj = (x, y) => { const [u, v] = rot(x, y); return M(mid + u, off + v * sign); };
    const box: Box = { x0: sx - (W + H) * mpm, x1: sx + (W + H) * mpm, y0: sy - (W + H) * mpm, y1: sy + (W + H) * mpm }, col = cols[i % 3], onCol = contrast(col, p.paper) > 1.45 ? p.paper : p.ink, wat = mix(col, p.paper, luminance(col) > 0.18 ? 0.42 : 0.18), pk = mix(col, p.ink, 0.08), boost = [0.95, 0.9, 0.82, 0.66, 0.5, 0.4];
    const poly = (fs: Float64Array[][]) => { const q = new Path(); for (const g of fs) if (hits(featureBox(g), box)) for (const r of g) { for (let j = 0; j < r.length; j += 2) { const [x, y] = f(r[j], r[j + 1]); if (j) q.lineTo(x, y); else q.moveTo(x, y); } q.close(); } return q; }, lines = (fs: Float64Array[][]) => { const q = new Path(); for (const g of fs) if (hits(featureBox(g), box)) { const r = g[0]; for (let j = 0; j < r.length; j += 2) { const [x, y] = f(r[j], r[j + 1]); if (j) q.lineTo(x, y); else q.moveTo(x, y); } } return q; };
    const clip = vert ? new Path().rect(-8, i ? y0 : -8, W + 16, len + (i ? 0.03 : 8)) : new Path().rect(i ? y0 : -8, -8, len + (i && i < N - 1 ? 0.03 : 8), foot + 8), art = [fill(new Path().rect(-20, -20, W + 40, H + 40), col), fill(poly(place.parks), pk, { evenodd: true }), fill(poly(place.water), wat, { evenodd: true })]; for (let q = 5; q >= 0; q--) art.push(stroke(lines(place.streets[q]), onCol, Math.max(k.lw(0.24, 0.13), (STREET_M[q] / mpm) * boost[q]))); k.push(group(art, clip));
    // the shared street, clipped to this band and pinned to the last one
    const inside = line.filter(q => q[0] > u0 && q[0] < u1), pts: [number, number][] = [[u0, crossAt(Math.max(u0, -len / 2))], ...inside, [u1, crossAt(Math.min(u1, len / 2))]]; pts.forEach(([u, v], j) => { const q = M(mid + u, off + v * sign); if (!i && !j) through.moveTo(...q); else through.lineTo(...q); });
    const here = M(mid, off + crossAt(0) * sign); spots.push([...here, col]); shift = off + leave;
    // paper tab: what happened here
    const words = [t.label, t.date ? fmtDate(t.date) : ''].filter(Boolean), em = k.bs(4.7); if (words.length) tabs.push(() => {
      const w = Math.max(...words.map((q, j) => k.bodyWidth(q, j ? 4.1 : 4.7, j ? k.t.figures : k.t.strong))) + em * 1.7, h = em * (words.length * 1.36 + 0.75), right = !vert || here[0] < W * 0.62, x = vert ? (right ? W - w : 0) : y0 + m * 0.6, y = vert ? y0 + len - h : foot - h; k.push(fill(new Path().rect(vert ? (right ? x : -8) : x, y, vert ? w + 8 : w, h + 0.03), p.paper)); words.forEach((q, j) => k.body(q, p.ink, x + em * 0.85, y + em * (1.25 + j * 1.36), j ? 4.1 : 4.7, { font: j ? k.t.figures : k.t.strong })); });
  });
  const hot = [p.accent, p.pop, p.ink].sort((a, b) => Math.min(...cols.map(c => contrast(b, c))) - Math.min(...cols.map(c => contrast(a, c))))[0], lw = k.lw(3.1), hotC = Math.min(...cols.map(c => contrast(p.accent, c))) > 1.35 ? p.accent : hot;
  k.push(group([stroke(through, p.paper, lw * 2.1, { cap: 'butt' }), stroke(through, hotC, lw, { cap: 'butt' })], new Path().rect(-8, -8, W + 16, foot + 8))); if (d.markers.some(q => q.style !== 'none')) for (const [x, y] of spots) { const r = S * 0.0135; k.push(fill(new Path().ellipse(x, y, r * 1.75), p.paper), fill(new Path().ellipse(x, y, r * 1.28), hotC), fill(new Path().ellipse(x, y, r * 0.55), p.paper)); }
  tabs.forEach(t => t()); const soft = readable(p.paper, mix(p.ink, p.paper, 0.25), p.ink);
  k.foot({ x: m, w: W - 2 * m, y: H - m * 0.72, rows: [k.words(d.subtitle, d.inscription, fmtDate(d.date))], ink: p.ink, soft, credits: ['osm'], h: H - foot - m * 1.75 - k.bs(4.6) * 1.6, max: S * 0.15, maxLines: 2, mm: 4.6 });
  k.notes.push('One real street from each place, joined end to end. Each place is turned to fit, all at one scale.'); return k.scene('Throughline', { metresPerMm: mpm, sourceToleranceM: Math.max(...trio.map(t => loadPlace(t.placeId).tolerance)) });
}
