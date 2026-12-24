import { Path } from './scene';
import type { MarkerStyle } from '../compositions/design';
/** Marker shapes, drawn here from scratch. Each fits a circle of radius r around the exact spot. */
export function markerShape(style: MarkerStyle, x: number, y: number, r: number): { path: Path; evenodd?: boolean } | null {
  const p = new Path();
  if (style === 'none') return null;
  if (style === 'dot') return { path: p.ellipse(x, y, r).ellipse(x, y, r * 0.42), evenodd: true };
  if (style === 'ring') return { path: p.ellipse(x, y, r * 1.15).ellipse(x, y, r * 0.84), evenodd: true };
  if (style === 'cross') { const a = r * 1.02, t = r * 0.27; return { path: p.poly([x - a + t, y - a - t, x, y - 2 * t, x + a - t, y - a - t, x + a + t, y - a + t, x + 2 * t, y, x + a + t, y + a - t, x + a - t, y + a + t, x, y + 2 * t, x - a + t, y + a + t, x - a - t, y + a - t, x - 2 * t, y, x - a - t, y - a + t]) }; }
  if (style === 'dock') { // a jetty from above: planks on two rails, reaching out from the shore
    const w = r * 0.5, n = 6, top = y - r * 1.05, st = (r * 2.1) / n; for (let i = 0; i < n; i++) p.rect(x - w, top + i * st, 2 * w, st * 0.74); for (const sx of [-1, 1]) p.rect(x + sx * w * 0.62 - w * 0.1, top, w * 0.2, r * 2.1); return { path: p };
  }
  if (style === 'canoe') { const L = r * 1.35, w = r * 0.4, c = Math.cos(-0.6), s = Math.sin(-0.6), q = (a: number, b: number): [number, number] => [x + a * c - b * s, y + a * s + b * c]; const hull = (l: number, h: number, rev: boolean) => { const d = rev ? -1 : 1; p.moveTo(...q(-l, 0)).curveTo(...q(-l * 0.4, -h * 1.33 * d), ...q(l * 0.4, -h * 1.33 * d), ...q(l, 0)).curveTo(...q(l * 0.4, h * 1.33 * d), ...q(-l * 0.4, h * 1.33 * d), ...q(-l, 0)).close(); }; hull(L, w, false); hull(L * 0.78, w * 0.62, true); for (const t of [-0.3, 0.3]) p.poly([...q(L * t - w * 0.13, -w * 0.62), ...q(L * t + w * 0.13, -w * 0.62), ...q(L * t + w * 0.13, w * 0.62), ...q(L * t - w * 0.13, w * 0.62)]); return { path: p }; }
  if (style === 'heart') {
    const q = (a: number, b: number): [number, number] => [x + a * r * 1.12, y + b * r * 1.12]; const c = (a: number, b: number, d: number, e: number, f: number, g: number) => p.curveTo(...q(a, b), ...q(d, e), ...q(f, g));
    p.moveTo(...q(0, 0.98)); c(-0.3, 0.66, -1.04, 0.3, -1.04, -0.3); c(-1.04, -0.72, -0.74, -0.92, -0.48, -0.92); c(-0.24, -0.92, -0.07, -0.78, 0, -0.56); c(0.07, -0.78, 0.24, -0.92, 0.48, -0.92); c(0.74, -0.92, 1.04, -0.72, 1.04, -0.3); c(1.04, 0.3, 0.3, 0.66, 0, 0.98); return { path: p.close() };
  }
  // house: a gable with a door, standing on the spot
  const a = r * 1.02; p.poly([x, y - a * 1.05, x + a, y - a * 0.12, x + a * 0.76, y - a * 0.12, x + a * 0.76, y + a * 0.92, x - a * 0.76, y + a * 0.92, x - a * 0.76, y - a * 0.12, x - a, y - a * 0.12]); return { path: p.poly([x - a * 0.2, y + a * 0.92, x + a * 0.2, y + a * 0.92, x + a * 0.2, y + a * 0.3, x - a * 0.2, y + a * 0.3]), evenodd: true };
}
/** the solid outline behind a marker, for halos */
export function markerBody(style: MarkerStyle, x: number, y: number, r: number): Path { if (style === 'heart' || style === 'cross') return markerShape(style, x, y, r)!.path; if (style === 'dock') return new Path().rect(x - r * 0.5, y - r * 1.05, r, r * 2.1); if (style === 'canoe') { const s = markerShape(style, x, y, r)!.path, q = new Path(); q.ops = s.ops.slice(0, 4); q.xy = s.xy.slice(0, 14); return q; } if (style === 'house') { const s = markerShape(style, x, y, r)!.path, p = new Path(); p.ops = s.ops.slice(0, 8); p.xy = s.xy.slice(0, 14); return p; } return new Path().ellipse(x, y, r * (style === 'ring' ? 1.15 : 1)); }
