import type { Item, Site } from './types';
import { bbox, footprint, housePoly, yardPoly } from './geometry';

export interface Guide { axis: 'x' | 'y'; at: number }
export const GRID = 0.5;
const PULL = 0.6;
const near = (v: number, list: number[]) => list.reduce<number | null>((b, c) => (Math.abs(c - v) <= PULL && (b === null || Math.abs(c - v) < Math.abs(b - v)) ? c : b), null);
export const toGrid = (v: number, g = GRID) => Math.round(v / g) * g;

/** Edges and centre lines worth lining up with: the yard, the house and other surfaces. */
export function snapLines(items: Item[], ignore: Set<string>, site: Site) {
  const xs: number[] = [], ys: number[] = [];
  const add = (b: ReturnType<typeof bbox>) => { xs.push(b.x0, b.x1); ys.push(b.y0, b.y1); };
  add(bbox(yardPoly(site)));
  const h = bbox(housePoly(site));
  xs.push(h.x0, h.x1); ys.push(h.y0, h.y1);
  for (const it of items) if (!ignore.has(it.id) && (it.kind === 'patio' || it.kind === 'path' || it.kind === 'bed' || it.kind === 'lawn' || it.kind === 'pergola') && it.rot % 90 === 0) add(bbox(footprint(it)));
  return { xs, ys };
}

/** Where a dragged item lands: line up with a neighbour if one is close, otherwise the half-foot grid. */
export function snapMove(it: Item, x: number, y: number, lines: { xs: number[]; ys: number[] }): { x: number; y: number; guides: Guide[] } {
  const guides: Guide[] = [], b = bbox(footprint({ ...it, x, y })), l = x - b.x0, r = b.x1 - x, t = y - b.y0, d = b.y1 - y;
  const pick = (c: number, lo: number, hi: number, list: number[], axis: 'x' | 'y') => {
    const a = near(c - lo, list), z = near(c + hi, list);
    const da = a === null ? Infinity : Math.abs(a - (c - lo)), dz = z === null ? Infinity : Math.abs(z - (c + hi));
    if (da === Infinity && dz === Infinity) return toGrid(c - lo) + lo;
    const at = da <= dz ? a! : z!;
    guides.push({ axis, at });
    return da <= dz ? at + lo : at - hi;
  };
  return { x: pick(x, l, r, lines.xs, 'x'), y: pick(y, t, d, lines.ys, 'y'), guides };
}

/** Resize from one corner while the opposite corner stays where it is. sx, sy are the dragged corner's signs in item space. */
export function resizeFrom(it: Item, sx: -1 | 1, sy: -1 | 1, local: { x: number; y: number }, min: number, grid: number | null, round: boolean): Item {
  const g = (v: number) => (grid ? toGrid(v, grid) : v);
  let w = Math.max(min, g(it.w / 2 + sx * local.x)), h = Math.max(min, g(it.h / 2 + sy * local.y));
  if (round) w = h = Math.max(w, h);
  const c = { x: (sx * (w - it.w)) / 2, y: (sy * (h - it.h)) / 2 };
  const a = (it.rot * Math.PI) / 180;
  return { ...it, w, h, x: it.x + c.x * Math.cos(a) - c.y * Math.sin(a), y: it.y + c.x * Math.sin(a) + c.y * Math.cos(a) };
}
