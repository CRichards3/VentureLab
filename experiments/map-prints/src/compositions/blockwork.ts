import { loadPlace } from '../data/places';
import { localFrame } from '../engine/geo';
import { luminance, readable, mix, wanted } from '../engine/color';
import type { Design } from './design';
import { clampView, featureBox, flat, fmtDate, group, hits, Kit, Path, fill, stroke, polygons, polylines, STREET_M, type Box } from './kit';
import type { SceneNode } from '../engine/scene';
import type { Place } from '../data/places';

const W0 = (b: Box) => b.x1 - b.x0;
/** Every city block as a solid tile. Colour comes from the bearing the block is built on, its distance from the spot, or its size. */
export function blockTiles(k: Kit, place: Place, d: Design, F: ReturnType<typeof flat>, page: Box, ground: string, o: { water?: string; park?: string; tiles?: string[]; gap?: number; streets?: string } = {}): SceneNode[] {
  const within = F.world(page), own = o.tiles ?? k.p.tiles, tiles = d.colourBy === 'distance' && k.p.mood === 'quiet' ? own.slice().sort((a, b) => luminance(a) - luminance(b)) : own, n = tiles.length, bins = tiles.map(() => new Path());
  const [sx, sy] = localFrame(place).fwd(d.spot), reach = (W0(page) / F.s) * 0.62;
  // the bearing that covers most ground in this view takes the first colour; colourShift lets you turn the wheel
  const area = new Float64Array(n * 3); place.blocks.forEach((b, i) => { const q = featureBox(b); if (hits(q, within)) area[Math.floor((place.bearing[i] / 90) * n * 3) % (n * 3)] += (q.x1 - q.x0) * (q.y1 - q.y0); });
  let top = 0, topV = -1; for (let i = 0; i < n * 3; i++) { const v = area[i] + area[(i + 1) % (n * 3)] + area[(i + n * 3 - 1) % (n * 3)]; if (v > topV) { topV = v; top = i; } } const zero = ((top + 0.5) / (n * 3)) * 90 - 45 / n;
  place.blocks.forEach((b, i) => {
    const q = featureBox(b); if (!hits(q, within)) return; let t: number;
    if (d.colourBy === 'distance') { const r = Math.hypot((q.x0 + q.x1) / 2 - sx, (q.y0 + q.y1) / 2 - sy) / reach; t = Math.floor(Math.min(0.999, r) * n); }
    else if (d.colourBy === 'size') t = Math.floor(Math.min(0.999, Math.max(0, (Math.log((q.x1 - q.x0) * (q.y1 - q.y0)) - 7) / 4.6)) * n);
    else t = Math.floor((((place.bearing[i] - zero + 180) % 90) / 90) * n);
    t = (t + d.colourShift) % n;
    for (const r of b) { const p = bins[t]; for (let j = 0; j < r.length; j += 2) { const [x, y] = F.f(r[j], r[j + 1]); if (j) p.lineTo(x, y); else p.moveTo(x, y); } p.close(); }
  });
  const wet: SceneNode[] = [fill(polygons(place.water, F.f, within), o.water ?? k.p.water, { evenodd: true }), fill(polygons(place.parks, F.f, within), o.park ?? k.p.park, { evenodd: true })];
  const out: SceneNode[] = []; bins.forEach((p, i) => { if (!p.empty) out.push(fill(p, tiles[i], { evenodd: true })); }); out.push(...wet);
  const gap = o.gap ?? 1;
  for (let c = 5; c >= 0; c--) { const p = polylines(place.streets[c], F.f, within); if (!p.empty) out.push(stroke(p, o.streets ?? ground, Math.max(k.lw(0.28, 0.16), STREET_M[c] * F.s * gap))); }
  return out;
}

export function blockwork(d: Design) {
  const k = new Kit(d), { W, H, S, p, m } = k, place = loadPlace(d.placeId), ground = p.paper; k.background = ground;
  const bleedBox: Box = { x0: -6, y0: -6, x1: W + 6, y1: H + 6 };
  const coords = k.coords(d.spot), side = H < W * 1.15, when = fmtDate(d.date);
  const mark = (F: ReturnType<typeof flat>, into: SceneNode[], area: Box) => k.markers(q => F.f(...localFrame(place).fwd(q)), { halo: ground, ink: p.ink, accent: wanted(ground, p.accent, p.ink), core: ground, area, into });
  let F: ReturnType<typeof flat>;
  if (d.crop === 'bleed') {
    F = flat(clampView(d.view, place, W, H, 0.42), S, W / 2, H * 0.42); const art = blockTiles(k, place, d, F, bleedBox, ground); k.push(...art);
    // a sign plate that grows out of the corner like one more block
    const maxW = S * (side ? 0.72 : 0.78), probe = k.titleBlock(d.title, p.ink, m, 0, maxW - m * 1.9, H * 0.2, { max: S * 0.2, maxLines: 2 }, []), cap = probe.bottom, rows = [d.subtitle, [when, coords].filter(Boolean).join('   ')].filter(Boolean);
    const em = k.bs(4.4), hPlate = m * 0.9 + cap + rows.length * em * 1.45 + em * 1.25 + m * 0.35 + k.bs(2.2) * 2.6 + m * 0.35, y0 = H - hPlate; const marks: SceneNode[] = []; mark(F, marks, { x0: 0, y0: 0, x1: W, y1: y0 }); k.push(...marks);
    k.push(fill(new Path().rect(-8, y0, maxW + 8, hPlate + 8), ground));
    let y = k.titleBlock(d.title, p.ink, m, y0 + m * 0.9, maxW - m * 1.9, H * 0.2, { max: S * 0.2, maxLines: 2 }).bottom;
    rows.forEach((r, i) => { y += em * (i ? 1.4 : 2.35); k.body(r, i ? mix(p.ink, ground, 0.12) : p.ink, m, y, 4.4, { width: maxW - m * 1.9, font: i ? k.t.figures : k.t.body }); });
    k.credit(['osm'], readable(ground, mix(p.ink, ground, 0.25), p.ink), m, H - m * 0.55, { width: maxW - m * 1.7 });
  } else {
    const shape = new Path(); let area: Box, cy: number;
    if (d.crop === 'roundel') { const R = side ? (k.wide ? H * 0.6 : W * 0.46) : W * 0.6, cx = side ? (k.wide ? W - R * 0.78 : W * 0.62) : W * 0.58; cy = side ? (k.wide ? H * 0.47 : W * 0.375) : H * 0.365; shape.ellipse(cx, cy, R); area = { x0: cx - R, x1: cx + R, y0: cy - R, y1: cy + R }; F = flat(clampView(d.view, place, W, H, cy / H, cx / W), S, cx, cy); }
    else {
      const x0 = side ? W * (k.wide ? 0.44 : 0.4) : m, x1 = W - m, top = m, bot = side ? H - m : H * 0.76, R = (x1 - x0) / 2, q = 0.5522847498 * R, cx = W / 2; cy = (top + bot) / 2;
      shape.moveTo(x0, bot).lineTo(x0, top + R).curveTo(x0, top + R - q, cx - q, top, cx, top).curveTo(cx + q, top, x1, top + R - q, x1, top + R).lineTo(x1, bot).close();
      area = { x0, x1, y0: top, y1: bot }; F = flat(clampView(d.view, place, W, H, cy / H, cx / W), S, cx, cy);
    }
    const art = blockTiles(k, place, d, F, area, ground); mark(F, art, area); k.push(group(art, shape));
    if (side && (k.wide || d.crop === 'arch')) { const w = (d.crop === 'arch' ? area.x0 : area.x0 + (area.x1 - area.x0) * 0.1) - m * 1.8; k.foot({ x: m, w, y: H - m * 0.7, rows: [d.subtitle, d.inscription, when, coords], ink: p.ink, soft: readable(ground, mix(p.ink, ground, 0.25), p.ink), credits: ['osm'], h: H * 0.5, max: S * 0.17, maxLines: 4 }); return k.scene('Blockwork', { view: F.view, origin: place, metresPerMm: 1 / F.s, sourceToleranceM: place.tolerance }); }
    const y = H - m * 1.35 - k.bs(4.6) * 1.75, tb = k.titleBlock(d.title, p.ink, m, y, W - 2 * m, side ? H * 0.11 : d.crop === 'roundel' ? H * 0.15 : H * 0.125, { anchor: 'bottom', max: S * 0.24, maxLines: side ? 1 : 2 });
    if (d.crop === 'roundel' && !side && d.inscription) k.wrapBody(d.inscription, 4.6, W * 0.4).slice(0, 3).forEach((l, i, a) => k.body(l, p.ink, m, tb.top - m * 0.55 - (a.length - 1 - i) * k.bs(4.6) * 1.25, 4.6));
    const y2 = y + k.bs(4.6) * 1.75; k.body(d.subtitle, p.ink, m, y2, 4.6, { width: W * 0.5 }); k.body([when, coords].filter(Boolean).join('   '), p.ink, W - m, y2, 4.2, { align: 'right', font: k.t.figures, width: W * 0.42 });
    k.credit(['osm'], readable(ground, mix(p.ink, ground, 0.25), p.ink), m, H - m * 0.6);
  }
  return k.scene('Blockwork', { view: F.view, origin: place, metresPerMm: 1 / F.s, sourceToleranceM: place.tolerance });
}
