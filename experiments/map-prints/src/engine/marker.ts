import { Path } from './scene';
import type { MarkerStyle } from '../compositions/design';
/** Marker shapes, drawn here from scratch. Each fits a circle of radius r around the exact spot. */
export function markerShape(style: MarkerStyle, x: number, y: number, r: number): { path: Path; evenodd?: boolean } | null {
  const p = new Path();
  if (style === 'none') return null;
  if (style === 'dot') return { path: p.ellipse(x, y, r).ellipse(x, y, r * 0.42), evenodd: true };
  if (style === 'ring') return { path: p.ellipse(x, y, r * 1.15).ellipse(x, y, r * 0.84), evenodd: true };
  if (style === 'cross') { const a = r * 1.02, t = r * 0.27; return { path: p.poly([x - a + t, y - a - t, x, y - 2 * t, x + a - t, y - a - t, x + a + t, y - a + t, x + 2 * t, y, x + a + t, y + a - t, x + a - t, y + a + t, x, y + 2 * t, x - a + t, y + a + t, x - a - t, y + a - t, x - 2 * t, y, x - a - t, y - a + t]) }; }
  if (style === 'dock') { const w = r * 0.24, a = r * 1.05; return { path: p.poly([x - w, y + a, x - w, y - a * 0.35, x - a, y - a * 0.35, x - a, y - a, x + a, y - a, x + a, y - a * 0.35, x + w, y - a * 0.35, x + w, y + a]) }; }
  if (style === 'heart') {
    const q = (a: number, b: number): [number, number] => [x + a * r * 1.12, y + b * r * 1.12]; const c = (a: number, b: number, d: number, e: number, f: number, g: number) => p.curveTo(...q(a, b), ...q(d, e), ...q(f, g));
    p.moveTo(...q(0, 0.98)); c(-0.3, 0.66, -1.04, 0.3, -1.04, -0.3); c(-1.04, -0.72, -0.74, -0.92, -0.48, -0.92); c(-0.24, -0.92, -0.07, -0.78, 0, -0.56); c(0.07, -0.78, 0.24, -0.92, 0.48, -0.92); c(0.74, -0.92, 1.04, -0.72, 1.04, -0.3); c(1.04, 0.3, 0.3, 0.66, 0, 0.98); return { path: p.close() };
  }
  // house: a gable with a door, standing on the spot
  const a = r * 1.02; p.poly([x, y - a * 1.05, x + a, y - a * 0.12, x + a * 0.76, y - a * 0.12, x + a * 0.76, y + a * 0.92, x - a * 0.76, y + a * 0.92, x - a * 0.76, y - a * 0.12, x - a, y - a * 0.12]); return { path: p.poly([x - a * 0.2, y + a * 0.92, x + a * 0.2, y + a * 0.92, x + a * 0.2, y + a * 0.3, x - a * 0.2, y + a * 0.3]), evenodd: true };
}
/** the solid outline behind a marker, for halos */
export function markerBody(style: MarkerStyle, x: number, y: number, r: number): Path { if (style === 'heart' || style === 'cross' || style === 'dock') return markerShape(style, x, y, r)!.path; if (style === 'house') { const s = markerShape(style, x, y, r)!.path, p = new Path(); p.ops = s.ops.slice(0, 8); p.xy = s.xy.slice(0, 14); return p; } return new Path().ellipse(x, y, r * (style === 'ring' ? 1.15 : 1)); }
