import { mix, readable } from '../engine/color';
import { fill, group, OVERDRAW, stroke, type Scene, type SceneNode } from '../engine/scene';
import { localFrame } from '../engine/geo';
import { sheet } from '../engine/units';
import type { Design, FrameId } from './design';
import { Kit, Path } from './kit';

export const FRAMES: { id: FrameId; name: string }[] = [{ id: 'none', name: 'None' }, { id: 'hairline', name: 'Hairline' }, { id: 'double', name: 'Double rule' }, { id: 'mat', name: 'Mat' }, { id: 'neatline', name: 'Neatline' }];
const MARGIN: Record<FrameId, number> = { none: 0, hairline: 0.05, double: 0.062, mat: 0.105, neatline: 0.058 };
/** nice steps for a graticule, in minutes of arc */
const STEPS = [0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 15, 30, 60];
const dm = (v: number, pos: string, neg: string) => { const a = Math.abs(v) + 1e-9, D = Math.floor(a), M = (a - D) * 60, r = Math.round(M * 100) / 100; return `${D}°${r < 10 ? '0' : ''}${Number.isInteger(r) ? r : r.toFixed(r * 10 % 1 ? 2 : 1)}′${v < 0 ? neg : pos}`; };

/** Draws the picture on a slightly smaller sheet, then puts a border round it. The picture is laid out for the smaller size, never squeezed. */
export function framed(d: Design, draw: (d: Design) => Scene): Scene {
  const f = d.frame; if (f === 'none') return draw(d); const { w: W, h: H } = d.sheet ?? sheet(d.size, d.shape), S = Math.min(W, H), g = S * MARGIN[f], w = W - 2 * g, h = H - 2 * g, s = draw({ ...d, sheet: { w, h } });
  const move = (n: SceneNode): SceneNode => (n.k === 'group' ? { ...n, clip: n.clip?.map((x, y) => [x + g, y + g]), children: n.children.map(move) } : { ...n, path: n.path.map((x, y) => [x + g, y + g]) });
  const k = new Kit({ ...d, sheet: { w: W, h: H } }), ink = k.p.ink, paper = k.p.paper, out: SceneNode[] = [], rect = (o: number) => new Path().rect(g - o, g - o, w + 2 * o, h + 2 * o), art = group([fill(new Path().rect(g - 1, g - 1, w + 2, h + 2), s.background), ...s.nodes.map(move)], rect(0));
  out.push(fill(new Path().rect(-OVERDRAW - 2, -OVERDRAW - 2, W + 2 * OVERDRAW + 4, H + 2 * OVERDRAW + 4), paper), art);
  if (f === 'hairline') out.push(stroke(rect(0), ink, k.lw(0.3), { cap: 'butt' }));
  if (f === 'double') out.push(stroke(rect(0), ink, k.lw(0.24), { cap: 'butt' }), stroke(rect(k.lw(2.1)), ink, k.lw(1.05), { cap: 'butt' }));
  if (f === 'mat') { const b = k.lw(1.1); out.push(fill(new Path().poly([g - b, g - b, g + w + b, g - b, g + w, g, g, g, g, g + h, g - b, g + h + b]), mix(paper, ink, 0.24)), fill(new Path().poly([g + w + b, g - b, g + w + b, g + h + b, g - b, g + h + b, g, g + h, g + w, g + h, g + w, g]), mix(paper, ink, 0.09))); }
  if (f === 'neatline') out.push(...neatline(k, g, w, h, s));
  return { ...s, w: W, h: H, background: paper, nodes: out, view: s.view && { ...s.view, px: s.view.px + g, py: s.view.py + g } };
}
/** Alternating black and white bar, one step per stretch of latitude or longitude, labelled at the round values. */
export function neatline(k: Kit, g: number, w: number, h: number, s: Scene): SceneNode[] {
  const ink = k.p.ink, paper = k.p.paper, b = k.lw(1.5), o = k.lw(0.9), out: SceneNode[] = [], solid = new Path(), rect = (e: number) => new Path().rect(g - e, g - e, w + 2 * e, h + 2 * e), lab: SceneNode[] = [];
  const bar = (side: number, a: number, z: number, v: boolean) => { a = Math.max(0, a); z = Math.min(v ? h : w, z); if (z <= a) return; if (v) solid.rect(side ? g + w + o : g - o - b, g + a, b, z - a); else solid.rect(g + a, side ? g + h + o : g - o - b, z - a, b); };
  const font = k.t.figures, mm = 2.5, em = k.bs(mm), off = o + b + k.lw(1.1), quiet = readable(paper, mix(ink, paper, 0.12), ink);
  if (s.view && s.origin) {
    const V = s.view, L = localFrame(s.origin), mpm = V.span / V.w, lonAt = (x: number) => L.inv(V.cx + (x - V.px) * mpm, V.cy).lon, latAt = (y: number) => L.inv(V.cx, V.cy - (y - V.py) * mpm).lat;
    const axis = (a: number, z: number, len: number, v: boolean) => {
      const d = ((z - a) * 60) / (len / 1), n = Math.abs(d * len), st = STEPS.find(q => n / q <= (v ? 14 : 12)) ?? 60, every = st * 4, lo = Math.min(a, z) * 60, hi = Math.max(a, z) * 60;
      for (let i = Math.floor(lo / st); i * st < hi; i++) { const p0 = ((i * st) / 60 - a) / (z - a), p1 = (((i + 1) * st) / 60 - a) / (z - a), u = Math.min(p0, p1) * len, q = Math.max(p0, p1) * len; if (i % 2 === 0) for (const sd of [0, 1]) bar(sd, u, q, v); }
      for (let i = Math.ceil(lo / every); i * every < hi; i++) { const at = (((i * every) / 60 - a) / (z - a)) * len, t = v ? dm((i * every) / 60, 'N', 'S') : dm((i * every) / 60, 'E', 'W'), half = k.bodyWidth(t, mm, font) / 2; if (at < half + b || at > len - half - b) continue; if (v) { k.body(t, quiet, g - off, g + at, mm, { align: 'center', rotate: -90, font }, lab); k.body(t, quiet, g + w + off, g + at, mm, { align: 'center', rotate: 90, font }, lab); } else { k.body(t, quiet, g + at, g - off, mm, { align: 'center', font }, lab); k.body(t, quiet, g + at, g + h + off + em * 0.7, mm, { align: 'center', font }, lab); } }
    };
    axis(lonAt(0), lonAt(w), w, false); axis(latAt(0), latAt(h), h, true);
  } else { const st = k.S * 0.05, ladder = (len: number, v: boolean) => { const n = Math.round(len / st / 2) * 2 + 1, q = len / n; for (let i = 0; i < n; i += 2) for (const sd of [0, 1]) bar(sd, i * q, (i + 1) * q, v); }; ladder(w, false); ladder(h, true); }
  out.push(fill(solid, ink), stroke(rect(0), ink, k.lw(0.3), { cap: 'butt' }), stroke(rect(o), ink, k.lw(0.16), { cap: 'butt' }), stroke(rect(o + b), ink, k.lw(0.22), { cap: 'butt' }), ...lab); return out;
}
