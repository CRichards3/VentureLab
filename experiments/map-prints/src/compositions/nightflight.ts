import { loadPlace } from '../data/places';
import { localFrame } from '../engine/geo';
import { moonAge, moonName, moonPhaseFraction } from '../engine/moon';
import { readable, mix } from '../engine/color';
import type { Design } from './design';
import { Kit, Path, fill, stroke, group, fmtDate } from './kit';

/** Lit part of a moon disc as one path. f = 0 new … 0.5 full … 1 new, northern-hemisphere view (waxing = right side lit). */
export function moonShape(cx: number, cy: number, r: number, f: number) {
  const q = 0.5522847498 * r, wax = f <= 0.5, sgn = wax ? 1 : -1, t = Math.cos(2 * Math.PI * f); // t: +1 new → −1 full
  const e = sgn * r * t, eq = sgn * q * t, p = new Path();
  p.moveTo(cx, cy - r).curveTo(cx + sgn * q, cy - r, cx + sgn * r, cy - q, cx + sgn * r, cy).curveTo(cx + sgn * r, cy + q, cx + sgn * q, cy + r, cx, cy + r);
  return p.curveTo(cx + eq, cy + r, cx + e, cy + q, cx + e, cy).curveTo(cx + e, cy - q, cx + eq, cy - r, cx, cy - r).close();
}

/** The place seen from a plane window: streets become dots of light that shrink towards the horizon. */
export function nightflight(d: Design) {
  const k = new Kit(d), { W, H, S, p, m } = k, N = p.night; k.background = N.ground; const place = loadPlace(d.placeId);
  const th = (d.heading * Math.PI) / 180, c = Math.cos(th), s = Math.sin(th), [ox, oy] = localFrame(place).fwd(d.spot);
  const yNear = H + 8, near = d.view.span * 0.36, back = near * 1.75; // spot sits `back` metres ahead of the lens
  const f = W * 0.95, far = 11500, vh = H > W * 1.15 ? H * 0.175 : S * 0.235, camH = ((yNear - vh) * near) / f; // virtual horizon
  const cam = (x: number, y: number): [number, number] => { const a = x - ox, b = y - oy; return [a * c - b * s, a * s + b * c + back]; };
  const proj = (l: number, dd: number): [number, number] => [W / 2 + (f * l) / dd, vh + (f * camH) / dd];
  const horizon = vh + (f * camH) / far;
  // water and parks, clipped at the near and far planes
  const clipD = (pts: number[], lim: number, keepAbove: boolean) => { const out: number[] = []; const n = pts.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = pts[i * 2], ay = pts[i * 2 + 1], bx = pts[j * 2], by = pts[j * 2 + 1], A = keepAbove ? ay >= lim : ay <= lim, B = keepAbove ? by >= lim : by <= lim; if (A) out.push(ax, ay); if (A !== B) { const t = (lim - ay) / (by - ay); out.push(ax + (bx - ax) * t, lim); } } return out; };
  const area = (fs: Float64Array[][]) => { const q = new Path(); for (const poly of fs) for (const r of poly) { const a: number[] = []; for (let i = 0; i < r.length; i += 2) a.push(...cam(r[i], r[i + 1])); const b = clipD(clipD(a, near * 0.98, true), far, false); if (b.length < 6) continue; const z: number[] = []; for (let i = 0; i < b.length; i += 2) z.push(...proj(b[i], b[i + 1])); q.poly(z); } return q; };
  // coarse water everywhere, then the core box again with the detailed outlines
  const core = [Float64Array.from([-place.hx, -place.hy, place.hx, -place.hy, place.hx, place.hy, -place.hx, place.hy])];
  k.push(fill(area(place.waterRing), N.water, { evenodd: true }), fill(area([core]), N.ground), fill(area(place.water), N.water, { evenodd: true }));
  const widths = [0.2, 0.27, 0.36, 0.48, 0.64, 0.85, 1.12, 1.5, 2, 2.6].map(w => w * k.k), dots = [0, 1, 2].map(() => widths.map(() => new Path())), trails = [0, 1].map(() => widths.map(() => new Path()));
  const bin = (w: number) => { let i = 0; while (i < widths.length - 1 && widths[i + 1] <= w) i++; return i; };
  const step = [13, 15, 18, 20, 23, 18], rad = [1.3, 1.35, 1.15, 1.0, 0.74, 0.72], tone = [0, 0, 0, 1, 1, 2]; let count = 0;
  const run = (line: Float64Array, cls: number) => {
    let acc = 0; const st = step[cls];
    for (let i = 2; i < line.length; i += 2) {
      const a = cam(line[i - 2], line[i - 1]), b = cam(line[i], line[i + 1]); if (Math.max(a[1], b[1]) < near) { continue; } const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.5) continue;
      if (cls === 0 && a[1] > near && b[1] > near && a[1] < far && b[1] < far) { // light trails on the fast roads
        const pa = proj(...a), pb = proj(...b); if (Math.min(pa[0], pb[0]) < W + 8 && Math.max(pa[0], pb[0]) > -8) trails[0][bin((k.k * 1.7 * near * 1.6) / ((a[1] + b[1]) / 2))].moveTo(...pa).lineTo(...pb);
      }
      while (acc <= L) {
        const t = acc / L, l = a[0] + (b[0] - a[0]) * t, dd = a[1] + (b[1] - a[1]) * t; const kk = near / Math.max(near * 0.5, dd);
        // keep dots at least ~0.55 mm apart on paper: far streets get fewer lights, not a grey smear
        acc += Math.max(st, (0.56 * k.k * dd) / f * (1 + dd / 12000));
        if (dd < near || dd > far) continue; const [x, y] = proj(l, dd); if (x < -8 || x > W + 8 || y > H + 8) continue;
        const tw = 0.82 + 0.36 * (((count * 7919) % 97) / 97); dots[tone[cls]][bin(rad[cls] * 2.2 * k.k * kk * tw)].dot(x, y); count++;
      }
      acc -= L;
    }
  };
  place.ring_.forEach((ls, i) => ls.forEach(l => run(l[0], i))); place.streets.forEach((ls, i) => ls.forEach(l => run(l[0], i)));
  trails[0].forEach((q, i) => { if (!q.empty) k.push(stroke(q, mix(N.lights[2], N.ground, 0.1), widths[i])); });
  [1, 2, 0].forEach(t => dots[t].forEach((q, i) => { if (!q.empty) k.push(stroke(q, N.lights[t], widths[i])); }));
  // spot: a ring of light on the ground
  if (d.markers.some(q => q.style !== 'none')) { const q = new Path(), q2 = new Path(); const pts: number[] = [], pt2: number[] = []; for (let i = 0; i < 64; i++) { const a = (i / 64) * 2 * Math.PI, r1 = near * 0.06, r2 = near * 0.028; pts.push(...proj(Math.cos(a) * r1, back + Math.sin(a) * r1)); pt2.push(...proj(Math.cos(a) * r2, back + Math.sin(a) * r2)); } q.poly(pts); q2.poly(pt2); k.push(fill(q, N.ground), stroke(q, N.lights[2], k.lw(1.1)), fill(q2, N.lights[2])); }
  // sky
  k.push(fill(new Path().rect(-8, -8, W + 16, horizon + 8), N.sky), fill(new Path().rect(-8, horizon - H * 0.012, W + 16, H * 0.012), N.haze));
  const on = readable(N.sky, N.moon, p.paper, p.ink, '#ffffff', '#101010'), age = d.date ? moonAge(d.date) : null;
  const R = S * 0.085, mx = W - m - R, my = m * 1.05 + R; let titleW = W - 2 * m;
  if (age !== null) {
    const phase = moonPhaseFraction(age); k.push(fill(new Path().ellipse(mx, my, R), mix(N.sky, N.ground, 0.22))); if (phase > 0.02 && phase < 0.98) k.push(group([fill(moonShape(mx, my, R, phase), N.moon)])); titleW = W - 2 * m - 2 * R - m * 0.6;
  }
  const lines = [fmtDate(d.date) + (age !== null ? `, ${moonName(age)}` : ''), d.subtitle].filter(s => s.trim()); const em = k.bs(4.6);
  lines.forEach((l, i) => k.body(l, on, m, m * 1.05 + em * 0.8 + i * em * 1.35, 4.6, { width: titleW }));
  const base = horizon - H * 0.012 - m * 0.5, textBot = m * 1.05 + lines.length * em * 1.35, titleTop = textBot + m * 0.35;
  const wide = k.t.caps ? W - 2 * m : W - 2 * m; const t0 = age !== null ? Math.max(titleTop, my + R + m * 0.35) : titleTop; // try beside the moon first, then under it
  const probe: typeof k.nodes = []; const A = k.titleBlock(d.title, on, m, base, titleW, base - titleTop, { anchor: 'bottom', max: S * 0.3 }, probe), B = k.titleBlock(d.title, on, m, base, wide, base - t0, { anchor: 'bottom', max: S * 0.3 }, []);
  if (A.em >= B.em) k.push(...probe); else k.titleBlock(d.title, on, m, base, wide, base - t0, { anchor: 'bottom', max: S * 0.3 });
  // foot: a quiet band so the credit and coordinates can be read over the lights
  const fh = m * 1.35; k.push(fill(new Path().rect(-8, H - fh, W + 16, fh + 8), N.ground)); const foot = readable(N.ground, N.lights[1], N.lights[0], '#ffffff');
  k.body(k.words(d.inscription, k.coords(d.spot)), readable(N.ground, N.lights[0], '#ffffff'), m, H - fh + k.bs(4) * 1.05, 4, { font: k.t.figures, width: W - 2 * m });
  k.credit(['osm'], foot, m, H - m * 0.4);
  k.notes.push(`${count.toLocaleString('en-US')} lights, one roughly every 13 to 23 m of street`);
  return k.scene('Night flight', { origin: place, metresPerMm: back / f, sourceToleranceM: place.tolerance });
}
