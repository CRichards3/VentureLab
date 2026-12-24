import { geoEquirectangular, geoPath, geoInterpolate, geoGraticule } from 'd3-geo';
import { haversine, type LL } from '../engine/geo';
import { contrast, mix, readable } from '../engine/color';
import { loadWorld } from '../data/world';
import type { Design } from './design';
import { fill, fmtDate, fmtInt, group, Kit, Path, stroke } from './kit';

/** Rotation that lays the great circle a→b along the equator with its midpoint at 0,0 */
export function legRotation(a: LL, b: LL): [number, number, number] {
  const mid = geoInterpolate([a.lon, a.lat], [b.lon, b.lat])(0.5) as [number, number], r = Math.PI / 180; const φ1 = mid[1] * r, λ = (b.lon - mid[0]) * r, φ2 = b.lat * r;
  const brg = Math.atan2(Math.sin(λ) * Math.cos(φ2), Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(λ)); return [-mid[0], -mid[1], brg / r - 90];
}
/** Each leg gets its own strip map, turned so the straight line between the two stops runs up (or down) the page. The strips
 *  alternate direction, so one unbroken line runs through the whole trip. After Ogilby's road strips of 1675. */
export function oneline(d: Design) {
  const k = new Kit(d), { W, H, S, p, m } = k, stops = d.stops, legs = stops.slice(1).map((b, i) => ({ a: stops[i], b, d: haversine(stops[i], b) })), N = legs.length; k.background = p.paper; if (N < 1) throw new Error('Add at least two stops.');
  const { land, borders } = loadWorld(), top = 0, bot = H > W * 1.15 ? H * 0.825 : H - S * 0.225, sw = W / N, turn = Math.min(sw * 0.5, S * 0.1), y0 = top + turn + S * 0.06, y1 = bot - turn - S * 0.047, len = y1 - y0; const T = p.tiles, pairs = [[T[5], T[3]], [T[2], T[0]], [T[3], T[5]], [T[0], T[2]], [T[4], T[2]], [T[1], T[5]]]; const line = new Path(), lw = k.lw(2.1);
  const landOn = (c: string, want: string) => (contrast(c, want) > 1.6 ? want : [p.tiles[3], p.pop, p.ink, p.paper].find(x => contrast(x, c) > 1.8) ?? p.paper); const labels: (() => void)[] = [];
  legs.forEach((L, i) => {
    const up = i % 2 === 0, x = i * sw, cx = x + sw / 2, ang = Math.max(1e-6, L.d / 6371008.8), sc = len / ang; const sea = pairs[i % 6][0], ground = landOn(sea, pairs[i % 6][1]);
    const pr = geoEquirectangular().rotate(legRotation(L.a, L.b)).scale(sc).translate([0, 0]).precision(0.3 * k.k); const pathOut = (g: any) => { const q = new Path(); 
      // equator → vertical axis. up: +x (towards b) maps to −y
      const M = (a: number, b: number): [number, number] => (up ? [cx + b, (y0 + y1) / 2 - a] : [cx - b, (y0 + y1) / 2 + a]); const ctx = { moveTo: (a: number, b: number) => { q.moveTo(...M(a, b)); }, lineTo: (a: number, b: number) => { q.lineTo(...M(a, b)); }, closePath: () => { q.close(); }, arc() {}, beginPath() {} };
      const hh = Math.max(len, H) * 0.75, ww = sw * 0.62; pr.clipExtent([[-hh, -ww], [hh, ww]]); geoPath(pr, ctx as any)(g); return q; };
    const L0 = i === 0 ? 8 : 0, R0 = i === N - 1 ? 8 : 0, clip = new Path().rect(x - L0, top - 8, sw + L0 + R0 + (i < N - 1 ? 0.05 : 0), bot - top + 8);
    const g10 = geoGraticule().step([10, 10])(); k.push(group([fill(new Path().rect(x - 8, top - 8, sw + 16, bot + 8), sea), stroke(pathOut(g10), mix(sea, ground, 0.22), k.lw(0.16)), fill(pathOut(land), ground, { evenodd: false }), stroke(pathOut(borders), mix(ground, sea, 0.4), k.lw(0.2))], clip));
    const ya = up ? y1 : y0, yb = up ? y0 : y1; if (i === 0) line.moveTo(cx, bot).lineTo(cx, ya); line.lineTo(cx, yb);
    if (i < N - 1) { const q = 0.5522847498, r = sw / 2, tY = Math.min(r, turn), s = up ? -1 : 1; line.curveTo(cx, yb + s * tY * q * 1.0, cx + r - r * q, yb + s * tY, cx + r, yb + s * tY).curveTo(cx + r + r * q, yb + s * tY, cx + sw, yb + s * tY * q, cx + sw, yb); } else line.lineTo(cx, up ? top - 8 : bot);
    const U = d.unit === 'km' ? 1000 : 1609.344; labels.push(() => { const t = `${fmtInt(L.d / U)} ${d.unit}`, mm = Math.min(4.2, (sw / k.k) * 0.13), wd = k.bodyWidth(t, mm, k.t.strong) + k.lw(2.4), h = k.bs(mm) * 1.35; const my = (y0 + y1) / 2; k.push(fill(new Path().rect(cx - h / 2 - lw * 0.45, my - wd / 2 - lw * 0.45, h + lw * 0.9, wd + lw * 0.9), p.paper), fill(new Path().rect(cx - h / 2, my - wd / 2, h, wd), p.ink)); k.body(t, readable(p.ink, p.paper, '#ffffff'), cx + k.bs(mm) * 0.34, my, mm, { rotate: -90, align: 'center', font: k.t.strong }); });
  });
  const lineC = p.ink; k.push(stroke(line, p.paper, lw * 1.9), stroke(line, lineC, lw)); labels.forEach(f => f());
  // stops: a dot at each end of every strip, one name tag where the line turns
  const tag = (t: string, x: number, y: number, maxW: number) => { const mm = 5, sz0 = k.bs(mm), w0 = k.bodyWidth(t, mm, k.t.strong), f = Math.min(1, (maxW - sz0 * 0.9) / w0), w = w0 * f + sz0 * f * 0.9, h = sz0 * f * 1.5; const X = Math.max(m * 0.4 + w / 2, Math.min(W - m * 0.4 - w / 2, x)); k.push(fill(new Path().rect(X - w / 2, y - h / 2, w, h), p.paper)); k.body(t, p.ink, X, y + sz0 * f * 0.35, mm * f, { align: 'center', font: k.t.strong }); };
  const r = Math.min(k.lw(2.6), sw * 0.1), dot = (x: number, y: number) => k.push(fill(new Path().ellipse(x, y, r * 1.4), p.paper), fill(new Path().ellipse(x, y, r), p.ink), fill(new Path().ellipse(x, y, r * 0.45), p.paper)); const tY = Math.min(sw / 2, turn);
  legs.forEach((_, i) => { const cx = i * sw + sw / 2; dot(cx, y0); dot(cx, y1); });
  stops.forEach((s, i) => { if (i === 0) tag(s.name, sw / 2, bot - turn * 0.42, sw * 0.94); else if (i === N) tag(s.name, W - sw / 2, (N - 1) % 2 === 0 ? top + turn * 0.62 : bot - turn * 0.42, sw * 0.94); else { const upL = (i - 1) % 2 === 0; tag(s.name, i * sw, upL ? y0 - tY : y1 + tY, sw * 1.3); } });
  // foot
  const on = p.ink, total = legs.reduce((a, l) => a + l.d, 0), U = d.unit === 'km' ? 1000 : 1609.344, em = k.bs(4.5), yb = H - m * 1.35 - em * 0.2;
  k.titleBlock(d.title, on, m, yb - em * 1.7, W - 2 * m, yb - em * 1.7 - bot - m * 0.55, { anchor: 'bottom', max: S * 0.2, maxLines: 2 });
  k.body([d.subtitle, d.inscription, fmtDate(d.date)].filter(Boolean).join('   '), on, m, yb, 4.5, { width: W * 0.58 }); k.body(`${fmtInt(total / U)} ${d.unit} in ${N} ${N === 1 ? 'leg' : 'legs'}`, on, W - m, yb, 4.5, { align: 'right', font: k.t.strong, width: W * 0.3 });
  k.credit(['world'], readable(p.paper, mix(p.ink, p.paper, 0.25), p.ink), m, H - m * 0.45);
  k.notes.push('Each strip has its own scale; distances are great-circle, city to city'); return k.scene('One line', {});
}
