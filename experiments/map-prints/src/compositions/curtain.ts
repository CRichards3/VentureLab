import { loadPlace, placeMeta, PLACES } from '../data/places';
import { parseRef } from '../data/need';
import { haversine } from '../engine/geo';
import { mix, ramp, readable, shade } from '../engine/color';
import { clock, resampleLocal, splits, trackCentre, unitMetres, type Split, type Track } from '../engine/track';
import type { Credit } from '../engine/credits';
import type { SceneNode } from '../engine/scene';
import type { Design, RouteInput } from './design';
import { addRing, featureBox, fill, fmtDate, fmtInt, group, hits, Kit, Path, stroke } from './kit';

/** the street map under a route: the design's own place if the route runs through it, else the nearest built-in one */
export function matchPlace(t: Track, own?: string) {
  const c = trackCentre(t); if (own && parseRef(own) && haversine(c, placeMeta(own)) < placeMeta(own).hx * 1.8) return placeMeta(own); let best = PLACES[0], bd = Infinity; for (const p of PLACES) { const d = haversine(c, p); if (d < bd) { bd = d; best = p; } }
  return bd < 9000 ? best : null;
}
/** 0 = slowest … 1 = fastest, clipped at the 6th/94th percentile so one stop does not flatten the rest */
export function paceScale(sp: Split[]) {
  const v = sp.filter(s => s.pace !== undefined && (s.full || sp.length < 3)).map(s => s.pace!).sort((a, b) => a - b); if (!v.length) return null;
  const q = (f: number) => v[Math.min(v.length - 1, Math.max(0, Math.round(f * (v.length - 1))))]; const lo = q(0.06), hi = q(0.94);
  return { of: (p: number) => (hi - lo < 1 ? 0.6 : Math.max(0, Math.min(1, 1 - (p - lo) / (hi - lo)))), fast: v[0], slow: v[v.length - 1] };
}
/** the ramp without its two darkest steps, so a wall never vanishes into the plate */
export const wallRamp = (k: Kit) => k.p.ramp.slice(1);

export function curtain(d: Design, route: RouteInput) {
  const k = new Kit(d), { W, H, S, p, m } = k, t = route.track, sp = splits(t, d.unit), ps = paceScale(sp); const srcs: Credit[] = [route.sample ? 'sample' : 'gpx'];
  const place = matchPlace(t, d.placeId), origin = place ?? trackCentre(t), n = Math.max(240, Math.min(1100, Math.round(t.length / 45)));
  const pts = resampleLocal(t, origin, n), th = (d.heading * Math.PI) / 180, c = Math.cos(th), s = Math.sin(th), RAD = Math.PI / 180;
  const cx = (Math.min(...pts.map(q => q.x)) + Math.max(...pts.map(q => q.x))) / 2, cy = (Math.min(...pts.map(q => q.y)) + Math.max(...pts.map(q => q.y))) / 2;
  const rot = (x: number, y: number): [number, number] => [(x - cx) * c - (y - cy) * s, (x - cx) * s + (y - cy) * c];
  const R = pts.map(q => { const [a, b] = rot(q.x, q.y); return { u: a, v: b, z: q.z, s: q.s }; });
  const u0 = Math.min(...R.map(q => q.u)), u1 = Math.max(...R.map(q => q.u)), v0 = Math.min(...R.map(q => q.v)), v1 = Math.max(...R.map(q => q.v));
  const range = Math.max(1, t.max - t.min), flatRun = !t.hasEle; let wallMax = H * (flatRun ? 0.05 : 0.17); const foot = H * 0.028, zoneTop = H * 0.215, zoneBot = H > W * 1.15 ? H * 0.745 : H * 0.71;
  // tilt the ground towards the viewer until the route fills the space between title and bars
  const fitS = (deg: number) => Math.min((W - 2 * m) / Math.max(1, u1 - u0), (zoneBot - zoneTop - wallMax * 0.7 - foot) / Math.max(1, (v1 - v0) * Math.sin(deg * RAD)));
  let deg = 38; while (deg < 56 && fitS(deg + 1) >= fitS(38) * 0.985) deg++;
  const pitch = deg * RAD, sp_ = Math.sin(pitch), cp = Math.cos(pitch), scale = fitS(deg);
  const X = (u: number) => W / 2 + (u - (u0 + u1) / 2) * scale;
  // whatever height the route does not need goes to taller walls first, then to the title
  const spare = zoneBot - H * 0.27 - ((v1 - v0) * sp_ * scale + wallMax * 0.8 + foot); if (!flatRun && spare > 0) wallMax = Math.min(H * 0.25, wallMax + spare * 0.85);
  const need = (v1 - v0) * sp_ * scale + wallMax * 0.8 + foot, lineTop = [d.subtitle, d.date, d.inscription].some(Boolean) ? k.bs(4.4) * 1.6 : 0, titleTop = m * 0.95 + lineTop, titleH = Math.max(H * 0.1, Math.min(H * 0.25, zoneBot - need - titleTop - H * 0.03));
  const head = k.titleBlock(d.title, p.ink, m, titleTop, W - 2 * m, titleH, { max: S * 0.3, maxLines: 2 }, []), zt = Math.max(titleTop, head.bottom) + H * 0.02;
  const midG = (zoneBot + zt + wallMax * 0.75 + foot) / 2; const Y = (v: number, h: number) => midG - (v - (v0 + v1) / 2) * sp_ * scale - h;
  const Ht = (z: number) => foot + (t.hasEle ? ((z - t.min) / range) * wallMax : wallMax * 0.5);
  // --- ground plate
  const plate = mix(p.ink, p.paper, 0.0), rr = Math.min(Math.max(...R.map(q => Math.hypot(q.u - (u0 + u1) / 2, q.v - (v0 + v1) / 2))) * 1.13, (zoneBot + H * 0.045 - midG) / (scale * sp_));
  const ell = new Path().ellipse(X((u0 + u1) / 2), Y((v0 + v1) / 2, 0), rr * scale, rr * scale * sp_); const under = ell.map((x, y) => [x, y + H * 0.012]);
  k.push(fill(under, mix(p.ink, p.paper, 0.42)), fill(ell, plate));
  const ground: SceneNode[] = [];
  if (place) {
    const P = loadPlace(place.id), f = (x: number, y: number): [number, number] => { const [a, b] = rot(x, y); return [X(a), Y(b, 0)]; }; srcs.unshift('osm');
    const vm = { x: (u0 + u1) / 2, y: (v0 + v1) / 2 }, wx = cx + vm.x * c + vm.y * s, wy = cy - vm.x * s + vm.y * c, box = { x0: wx - rr, x1: wx + rr, y0: wy - rr, y1: wy + rr };
    const w = new Path(); for (const q of [...P.waterRing]) if (hits(featureBox(q), box)) for (const r of q) addRing(w, r, f, true); const wc = mix(plate, p.water, 0.2); ground.push(fill(w, wc, { evenodd: true })); { const q = new Path(), c2 = new Path(); addRing(c2, [-P.hx, -P.hy, P.hx, -P.hy, P.hx, P.hy, -P.hx, P.hy], f, true); for (const g of P.water) for (const r of g) addRing(q, r, f, true); ground.push(fill(c2, plate), { k: 'path', path: q, fill: wc, evenodd: true, stroke: wc, w: k.lw(0.35) }); }
    const line = (fs: Float64Array[][]) => { const q = new Path(); for (const l of fs) if (hits(featureBox(l), box)) addRing(q, l[0], f, false); return q; };
    ground.push(stroke(line(P.streets[4]), mix(plate, p.paper, 0.2), k.lw(0.16)), stroke(line(P.streets[3]), mix(plate, p.paper, 0.32), k.lw(0.22)));
    for (const i of [2, 1, 0]) ground.push(stroke(line([...P.streets[i], ...P.ring_[i]]), mix(plate, p.paper, 0.42), k.lw(0.3))); ground.push(stroke(line(P.ring_[3]), mix(plate, p.paper, 0.28), k.lw(0.18)));
  } else { // no baked streets here: distance rings around the middle of the route
    const U = unitMetres(d.unit), st = [1, 2, 5, 10, 20, 50, 100, 200].map(v => v * U).find(v => rr / v < 9) ?? rr / 6;
    for (let r = st; r < rr; r += st) ground.push(stroke(new Path().ellipse(X((u0 + u1) / 2), Y((v0 + v1) / 2, 0), r * scale, r * scale * sp_), mix(plate, p.paper, 0.3), k.lw(0.2)));
  }
  k.push(group(ground, ell));
  // --- shadow, then the wall, back to front
  const Lx = 0.42, Ly = 0.2; const sh = new Path(); for (let i = 1; i < n; i++) { const a = R[i - 1], b = R[i], ha = Ht(a.z), hb = Ht(b.z), ax = X(a.u), ay = Y(a.v, 0), bx = X(b.u), by = Y(b.v, 0); const q = [ax, ay, bx, by, bx + hb * Lx, by + hb * Ly, ax + ha * Lx, ay + ha * Ly]; const area = (q[2] - q[0]) * (q[5] - q[1]) - (q[4] - q[0]) * (q[3] - q[1]); sh.poly(area > 0 ? q : [q[0], q[1], q[6], q[7], q[4], q[5], q[2], q[3]]); }
  k.push(group([fill(sh, shade(plate, 0.62))], ell));
  const cols = wallRamp(k), U = unitMetres(d.unit), colAt = (dist: number, z: number) => { const x = sp[Math.min(sp.length - 1, Math.floor(dist / U))]; return ps && x.pace !== undefined ? ramp(cols, ps.of(x.pace)) : ramp(cols, t.hasEle ? (z - t.min) / range : 0.7); };
  const order = Array.from({ length: n - 1 }, (_, i) => i).sort((a, b) => R[b].v + R[b + 1].v - (R[a].v + R[a + 1].v)); const top = k.lw(0.62), edge = p.paper, seam = k.lw(0.36, 0.2);
  const marks: SceneNode[] = [];
  for (const i of order) {
    const a = R[i], b = R[i + 1], ha = Ht(a.z), hb = Ht(b.z), ax = X(a.u), bx = X(b.u), ay = Y(a.v, 0), by = Y(b.v, 0); if (Math.abs(ax - bx) + Math.abs(ay - by) < 1e-4) continue;
    const base = colAt((a.s + b.s) / 2, (a.z + b.z) / 2), q0 = R[Math.max(0, i - 5)], q1 = R[Math.min(n - 1, i + 6)], ang = Math.atan2(q1.v - q0.v, q1.u - q0.u), lit = 0.91 + 0.1 * Math.cos(2 * (ang - 0.35)); const col = shade(base, lit);
    const quad = new Path().poly([ax, ay, bx, by, bx, by - hb, ax, ay - ha]); k.push({ k: 'path', path: quad, fill: col, stroke: col, w: seam, cap: 'butt' });
    const kmA = Math.floor(a.s / U), kmB = Math.floor(b.s / U);
    if (kmB > kmA && kmB < t.length / U) { const f = (kmB * U - a.s) / (b.s - a.s), x = ax + (bx - ax) * f, y = ay + (by - ay) * f, h = ha + (hb - ha) * f, five = kmB % 5 === 0; k.push(stroke(new Path().moveTo(x, y).lineTo(x, y - h), five ? edge : shade(base, 0.7), k.lw(five ? 0.5 : 0.22), { cap: 'butt' })); if (five) marks.push(...flag(k, String(kmB), x, y - h)); }
    k.push(stroke(new Path().moveTo(ax, ay - ha).lineTo(bx, by - hb), edge, top));
  }
  k.push(...marks);
  for (const [q, last] of [[R[0], false], [R[n - 1], true]] as const) { const x = X(q.u), y = Y(q.v, Ht(q.z)), r = k.lw(2); k.push(fill(new Path().ellipse(x, y, r * 1.25), p.ink), fill(new Path().ellipse(x, y, r), last ? p.accent : p.paper)); if (last) k.push(fill(new Path().ellipse(x, y, r * 0.42), p.paper)); }
  // --- title over the horizon; one bar per split and the figures underneath
  const line = [d.subtitle, fmtDate(d.date), d.inscription].filter(Boolean).join('   '), em = k.bs(4.4); if (line) k.body(line, p.ink, m, m * 0.95 + em * 0.6, 4.4, { width: W - 2 * m });
  k.titleBlock(d.title, p.ink, m, titleTop, W - 2 * m, titleH, { max: S * 0.3, maxLines: 2 });
  const barTop = H > W * 1.15 ? H * 0.83 : H * 0.8, barH = H * 0.055, x0 = m, x1 = W - m, total = t.length, slow = ps?.slow ?? 1;
  if (ps) for (const q of sp) { const xa = x0 + (q.from / total) * (x1 - x0), xb = x0 + (q.to / total) * (x1 - x0), g = Math.min(k.lw(0.3), (xb - xa) * 0.18), h = barH * (0.25 + 0.75 * Math.min(1, ((q.pace ?? slow) - ps.fast * 0.8) / Math.max(1, slow - ps.fast * 0.8))); k.push(fill(new Path().rect(xa, barTop, xb - xa - g, h), ramp(cols, ps.of(q.pace ?? slow)))); }
  if (ps) { const every = sp.length > 30 ? 5 : sp.length > 14 ? 2 : 1; for (const q of sp) if (q.index % every === 0 && q.full) k.body(String(q.index), p.ink, x0 + ((q.from + q.to) / 2 / total) * (x1 - x0), barTop - k.bs(2.6) * 0.45, 2.6, { align: 'center', font: k.t.figures }); }
  const fig: [string, string][] = [[`${(t.length / U).toFixed(t.length / U < 100 ? 1 : 0)} ${d.unit}`, 'distance']]; if (t.seconds) { fig.push([clock(t.seconds, true), 'time'], [`${clock(t.seconds / (t.length / U))}`, `per ${d.unit}`]); } if (t.hasEle) fig.push([d.unit === 'km' ? `${fmtInt(t.gain)} m` : `${fmtInt(t.gain * 3.28084)} ft`, 'climbed']);
  const y2 = ps ? barTop + barH + k.bs(8) * 1.0 : H * 0.88, cw = (W - 2 * m) / 4; fig.forEach(([v, l], i) => { const sz = k.body(v, p.ink, m + i * cw, y2, 8, { font: k.t.strong, width: cw * 0.92 }); k.body(l, p.ink, m + i * cw, y2 + sz * 0.62, 3.4); });
  const ex = t.hasEle ? (wallMax / range) / (scale * cp) : 0;
  const note = ps ? `Bars: longer is slower. Fastest ${clock(ps.fast)}, slowest ${clock(ps.slow)} per ${d.unit}.` : 'Colour follows height.'; k.body(`${note}${t.hasEle ? ` Height drawn ×${ex < 10 ? ex.toFixed(1) : Math.round(ex)}.` : ''}`, mix(p.ink, p.paper, 0.18), W - m, H - m * 0.45 - k.bs(2.4) * 1.5, 2.6, { align: 'right' });
  k.credit(srcs, readable(p.paper, mix(p.ink, p.paper, 0.25), p.ink), m, H - m * 0.45);
  k.notes.push(`${sp.length} splits, ${n - 1} wall panels`);
  return k.scene('Curtain', { metresPerMm: 1 / scale });
}
function flag(k: Kit, s: string, x: number, y: number): SceneNode[] {
  const out: SceneNode[] = [], h = k.lw(3.1), em = k.bs(3), w = Math.max(k.bodyWidth(s, 3, k.t.strong) + k.lw(1.8), h * 1.25), y1 = y - k.lw(2.4);
  out.push(stroke(new Path().moveTo(x, y).lineTo(x, y1), k.p.paper, k.lw(0.5), { cap: 'butt' }), fill(new Path().rect(x - w / 2, y1 - h * 1.25, w, h * 1.25), k.p.paper)); k.body(s, k.p.ink, x, y1 - h * 0.625 + em * 0.35, 3, { align: 'center', font: k.t.strong }, out); return out;
}
