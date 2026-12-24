import { loadPlace, PLACE_TOLERANCE_M } from '../data/places';
import { formatLatLon, localFrame } from '../engine/geo';
import { mix, readable } from '../engine/color';
import { capRatio, measure, outline } from '../engine/text';
import type { Design } from './design';
import { blockTiles } from './blockwork';
import { clampView, fill, flat, fmtDate, group, Kit, Path } from './kit';

export interface Row { s: string; em: number; sx: number }
/** Break a name into rows that fill a w×h block. Rows are set to full width; letters may be squeezed or stretched by ±28 % at most. */
export function stackName(name: string, w: number, h: number, gap: number, width1: (s: string) => number, cap: number): Row[] {
  const s = name.trim().replace(/\s+/g, ' '); if (!s) return []; const cs = [...s]; let bestR: Row[] = [], bestScore = Infinity;
  const evaluate = (rows: string[]) => {
    const natural = rows.map(r => w / width1(r)), hs = natural.map(e => e * cap), total = hs.reduce((a, b) => a + b, 0) + gap * (rows.length - 1);
    const f = (h - gap * (rows.length - 1)) / (total - gap * (rows.length - 1)), g = Math.max(0.78, Math.min(1.28, f)); // g>1: taller letters, i.e. narrower
    const used = hs.reduce((a, b) => a + b * g, 0) + gap * (rows.length - 1); if (used > h * 1.001) { return; }
    const mean = hs.reduce((a, b) => a + b, 0) / hs.length, uneven = hs.reduce((a, b) => a + Math.abs(b - mean), 0) / mean / hs.length, midword = rows.slice(0, -1).filter((r, i) => !(r.endsWith(' ') || rows[i + 1].startsWith(' '))).length;
    const lone = rows.filter(r => [...r.trim()].length === 1).length; const score = (1 - used / h) * 3 + Math.abs(Math.log(g)) * 0.9 + uneven * 1.5 + midword * 0.1 + lone * 0.5; if (score < bestScore) { bestScore = score; bestR = rows.map((r, i) => ({ s: r.trim(), em: natural[i] * g, sx: 1 / g })); }
  };
  const max = Math.min(6, cs.length); const rec = (from: number, rows: string[], left: number) => { if (left === 1) { const r = cs.slice(from).join(''); if (r.trim()) evaluate([...rows, r]); return; } for (let i = from + 1; i <= cs.length - left + 1; i++) { const r = cs.slice(from, i).join(''); if (r.trim()) rec(i, [...rows, r], left - 1); } };
  if (cs.length <= 18) for (let n = 1; n <= max; n++) rec(0, [], n); else { const words = s.split(' '); if (words.length > 1) for (let n = 1; n <= Math.min(6, words.length); n++) { const go = (i: number, rows: string[]): void => { if (rows.length === n - 1) { evaluate([...rows, words.slice(i).join(' ')]); return; } for (let j = i + 1; j <= words.length - (n - rows.length - 1); j++) go(j, [...rows, words.slice(i, j).join(' ')]); }; go(0, []); } }
  if (!bestR.length) { const e = Math.min(w / width1(s), h / cap); bestR = [{ s, em: e, sx: 1 }]; } return bestR;
}

/** The name is the window. The map runs on behind it in two colourways: full colour inside the letters, near-silent outside. */
export function lettered(d: Design) {
  const k = new Kit(d), { W, H, p, m } = k, place = loadPlace(d.placeId); k.background = p.paper; const F = flat(clampView(d.view, place, W, H), W, W / 2, H / 2), page = { x0: -6, y0: -6, x1: W + 6, y1: H + 6 };
  const font = k.t.display, cap = capRatio(font), foot = m * 1.9, bx = m * 0.62, bw = W - 2 * bx, bh = H - foot - bx, gap = W * 0.022; const rows = stackName(k.cased(d.title || place.name), bw, bh, gap, s => measure(s.trim(), font, 1, 0), cap);
  const quiet = mix(p.paper, p.ink, 0.075), q2 = mix(p.paper, p.ink, 0.05); k.push(...blockTiles(k, place, d, F, page, p.paper, { tiles: p.tiles.map(() => quiet), water: q2, park: q2 }));
  const clip = new Path(), usedH = rows.reduce((a, r) => a + r.em * cap, 0) + gap * (rows.length - 1); let y = bx + Math.max(0, (bh - usedH) / 2); for (const r of rows) { y += r.em * cap; clip.add(outline(r.s, { font, size: r.em, x: bx + bw / 2, y, align: 'center', sx: r.sx }).path); y += gap; }
  const lt = clip.map((x, yy) => [x + k.lw(1.3), yy + k.lw(1.7)]); k.push(fill(lt, mix(p.paper, p.ink, 0.32)));
  const art = blockTiles(k, place, d, F, page, p.paper, { gap: 0.8 }); if (d.marker) { const [x, yy] = F.f(...localFrame(place).fwd(d.spot)), r = W * 0.016; art.push(fill(new Path().ellipse(x, yy, r * 1.7), p.paper), fill(new Path().ellipse(x, yy, r * 1.3), p.ink), fill(new Path().ellipse(x, yy, r * 0.6), p.paper)); }
  k.push({ ...group([fill(new Path().rect(-8, -8, W + 16, H + 16), p.paper), ...art], clip) }); const names = rows.map(r => r.s).join(' / '); k.push({ k: 'path', path: new Path().dot(-7, -7), fill: p.paper, text: names, role: 'title', sizeMm: rows[0]?.em, capMm: (rows[0]?.em ?? 0) * cap });
  k.push(fill(new Path().rect(-8, H - foot * 0.86, W + 16, foot + 8), p.paper)); const em = k.bs(4.6), yb = H - foot * 0.86 + em * 1.35; k.body([d.subtitle, d.inscription, fmtDate(d.date)].filter(Boolean).join('   '), p.ink, bx, yb, 4.6, { width: bw * 0.6 }); k.body(formatLatLon(d.spot), p.ink, W - bx, yb, 4.2, { align: 'right', font: k.t.figures, width: bw * 0.36 });
  k.credit(['osm'], readable(p.paper, mix(p.ink, p.paper, 0.2), p.ink), bx, H - m * 0.45); return k.scene('Lettered', { view: F.view, metresPerMm: 1 / F.s, sourceToleranceM: PLACE_TOLERANCE_M });
}
