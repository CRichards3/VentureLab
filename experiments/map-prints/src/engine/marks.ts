import { Path } from './scene';
/** 5 mm crop marks starting 2 mm outside the bleed, pointing at the trim corners. */
export function cropMarks(w: number, h: number, bleed: number) {
  const p = new Path(), a = bleed + 2, b = bleed + 7;
  for (const [x, sx] of [[0, -1], [w, 1]] as const) for (const [y, sy] of [[0, -1], [h, 1]] as const) {
    p.moveTo(x + sx * a, y).lineTo(x + sx * b, y); p.moveTo(x, y + sy * a).lineTo(x, y + sy * b);
  }
  return p;
}
