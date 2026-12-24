import { outline } from '../engine/text';
import { loadPlace, placeMeta } from '../data/places';
import { haversine, localFrame } from '../engine/geo';
import { contrast, luminance, mix, readable } from '../engine/color';
import type { Design, Trio } from './design';
import { fill, flat, fmtDate, fmtInt, group, Kit, Path, polygons, polylines, STREET_M, stroke } from './kit';
import type { SceneNode } from '../engine/scene';

/** Two places as two discs. Where they overlap is a third place: the one you share. All three at one scale. */
export function overlap(d: Design) {
  const k = new Kit(d), { W, H, S, p, m } = k; k.background = p.paper; const zoneB = H * 0.74, R = k.wide ? Math.min(W * 0.27, (zoneB - m * 0.7) * 0.5) : Math.min(W * 0.4, (zoneB - m * 0.7) * 0.44), A = k.wide ? { x: W / 2 - R * 0.6, y: m * 0.7 + R } : { x: W * 0.35, y: m * 0.7 + R }, B = k.wide ? { x: W / 2 + R * 0.6, y: m * 0.7 + R } : { x: W * 0.65, y: zoneB - R }; const span = d.view.span;
  const spotOf = (t: Trio) => t.spot ?? placeMeta(t.placeId).spot;
  const layer = (t: Trio, cx: number, cy: number, r: number, at: { x: number; y: number }, ground: string, line: string, water: string): SceneNode[] => {
    const pl = loadPlace(t.placeId), [x, y] = localFrame(pl).fwd(spotOf(t)), F = flat({ cx: x, cy: y, span }, S, at.x, at.y), w = F.world({ x0: cx - r, x1: cx + r, y0: cy - r, y1: cy + r });
    const out: SceneNode[] = [fill(new Path().ellipse(cx, cy, r * 1.05), ground), fill(polygons(pl.water, F.f, w), water, { evenodd: true })]; const boost = [1.0, 0.95, 0.85, 0.7, 0.52, 0.45];
    for (let c = 5; c >= 0; c--) out.push(stroke(polylines(pl.streets[c], F.f, w), line, Math.max(k.lw(0.26, 0.14), STREET_M[c] * F.s * boost[c]))); return out;
  };
  const [cA, cB, lensC] = p.trio, lineOn = (c: string) => (contrast(c, p.paper) > 1.45 ? p.paper : p.ink), wat = (c: string) => (luminance(c) > 0.18 ? mix(c, p.paper, 0.42) : mix(c, p.paper, 0.16));
  // the two outer spots are pushed away from the lens so the third place never hides them
  const L = Math.hypot(B.x - A.x, B.y - A.y), ux = (B.x - A.x) / L, uy = (B.y - A.y) / L, off = R * 0.42, sA = { x: A.x - ux * off, y: A.y - uy * off }, sB = { x: B.x + ux * off, y: B.y + uy * off };
  const dA = new Path().ellipse(A.x, A.y, R), dB = new Path().ellipse(B.x, B.y, R), mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
  k.push(group(layer(d.trio[0], A.x, A.y, R, sA, cA, lineOn(cA), wat(cA)), dA), group(layer(d.trio[1], B.x, B.y, R, sB, cB, lineOn(cB), wat(cB)), dB), group([group(layer(d.trio[2], mx, my, R, { x: mx, y: my }, lensC, lineOn(lensC), wat(lensC)), dB)], dA));
  // spots, joined by one line through all three
  const ink = p.ink, hot = contrast(p.accent, lensC) > 2 ? p.accent : p.pop; if (d.markers.some(q => q.style !== 'none')) for (const [x, y, c] of [[sA.x, sA.y, cA], [sB.x, sB.y, cB], [mx, my, lensC]] as const) { const r = S * 0.0145; k.push(fill(new Path().ellipse(x, y, r * 1.7), lineOn(c)), fill(new Path().ellipse(x, y, r), contrast(hot, lineOn(c)) > 1.6 && hot !== c ? hot : c)); }
  // labels sit in the free corners
  const la = d.trio[0].label, lb = d.trio[1].label, lc = d.trio[2].label; const same = d.trio[0].placeId === d.trio[1].placeId, dist = haversine(spotOf(d.trio[0]), spotOf(d.trio[1])), U = d.unit === 'km' ? 1000 : 1609.344;
  // in a wide sheet the corner beside the disc narrows downwards, so measure it at the last line a label may use
  const yl = m * 0.75 + k.bs(5.2) * 2.3, dy = Math.abs(A.y - yl), cw = k.wide ? Math.max(W * 0.08, Math.min(A.x, W - B.x) - Math.sqrt(Math.max(0, R * R - dy * dy)) - m * 1.25) : W * 0.24; const lab = (s: string, x: number, y: number, al: 'left' | 'right') => { const ls = k.wrapBody(s, 5.2, cw, k.t.strong).slice(0, 3); ls.forEach((l, i) => k.body(l, ink, x, y + i * k.bs(5.2) * 1.2, 5.2, { font: k.t.strong, align: al, width: cw })); return ls.length; };
  if (k.wide) { lab(la, m, m * 0.75 + k.bs(5.2) * 0.8, 'left'); lab(lb, W - m, m * 0.75 + k.bs(5.2) * 0.8, 'right'); } else {
    lab(la, W - m, m * 0.75 + k.bs(5.2) * 0.8, 'right'); const nb = k.wrapBody(lb, 5.2, cw, k.t.strong).slice(0, 3).length; lab(lb, m, zoneB - (nb - 1) * k.bs(5.2) * 1.2, 'left');
    // each name stands across from its own disc, so a hairline says which one it belongs to
    const run = (s: string) => outline(k.wrapBody(s, 5.2, cw, k.t.strong)[0] ?? '', { font: k.t.strong, size: k.bs(5.2), x: 0, y: 0 }).width, up = k.bs(5.2) * 0.26, gap = k.bs(5.2) * 0.7, edge = (o: { x: number; y: number }, y: number, side: number) => { const q = R * R - (y - o.y) ** 2; return q > 0 ? o.x + side * Math.sqrt(q) : NaN; };
    const yA = m * 0.75 + k.bs(5.2) * 0.8 - up, xA = edge(A, yA, 1), eA = W - m - run(la) - gap, yB = zoneB - (nb - 1) * k.bs(5.2) * 1.2 - up, xB = edge(B, yB, -1), eB = m + run(lb) + gap, rule = new Path(); if (la && eA - xA > gap) rule.moveTo(xA + gap * 0.5, yA).lineTo(eA, yA); if (lb && xB - eB > gap) rule.moveTo(eB, yB).lineTo(xB - gap * 0.5, yB); if (!rule.empty) k.push(stroke(rule, ink, k.lw(0.3)));
  }
  const em = k.bs(4.6), yL = H - m * 1.35 - em * 0.3; k.titleBlock(d.title, ink, m, yL - em * 1.85, W - 2 * m, yL - em * 1.85 - zoneB - m * 0.7, { anchor: 'bottom', max: S * 0.24, maxLines: 2 });
  k.body([lc, fmtDate(d.date)].filter(Boolean).join(', '), ink, m, yL, 4.6, { width: W * 0.52 }); k.body(same ? d.subtitle : [d.subtitle, `${fmtInt(dist / U)} ${d.unit} apart`].filter(Boolean).join('   '), ink, W - m, yL, 4.6, { align: 'right', font: k.t.figures, width: W * 0.38 });
  k.credit(['osm'], readable(p.paper, mix(p.ink, p.paper, 0.25), p.ink), m, H - m * 0.5); k.notes.push('All three maps share one scale'); return k.scene('Overlap', { metresPerMm: span / S, sourceToleranceM: Math.max(...d.trio.map(t => loadPlace(t.placeId).tolerance)) });
}
