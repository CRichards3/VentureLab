import type { Item, Material, Pt, Site } from './types';
import { bbox, footprint, housePoly, inPoly, yardPoly } from './geometry';

/** Things that cover ground, bottom to top. Within a layer, later items win. */
const LAYER: Partial<Record<Item['kind'], number>> = { lawn: 0, bed: 1, path: 2, patio: 3 };
export const isSurface = (it: Item) => LAYER[it.kind] !== undefined;
export const isHard = (it: Item) => it.kind === 'patio' || it.kind === 'path';

export function stackOrder(items: Item[]): Item[] {
  return items.map((it, i) => ({ it, i })).filter((e) => isSurface(e.it))
    .sort((a, b) => LAYER[a.it.kind]! - LAYER[b.it.kind]! || a.i - b.i).map((e) => e.it);
}

type Iv = [number, number];
function spanAt(poly: Pt[], x: number): Iv | null {
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    if ((a.x <= x && b.x >= x) || (b.x <= x && a.x >= x)) {
      if (Math.abs(b.x - a.x) < 1e-12) continue;
      const y = a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
      lo = Math.min(lo, y); hi = Math.max(hi, y);
    }
  }
  return hi > lo ? [lo, hi] : null;
}
function lengthOutside(iv: Iv, covers: Iv[]): number {
  let len = iv[1] - iv[0], cur = iv[0];
  covers.sort((a, b) => a[0] - b[0]);
  for (const [a, b] of covers) {
    const s = Math.max(a, cur), e = Math.min(b, iv[1]);
    if (e > s) { len -= e - s; cur = e; }
  }
  return Math.max(0, len);
}

/**
 * Net visible area of every surface, so a path that runs under a patio is not paid for twice.
 * Sweeps vertical strips; strip edges sit on every polygon vertex so axis-aligned layouts are exact.
 */
export function netAreas(items: Item[], site: Site): Map<string, number> {
  const stack = stackOrder(items);
  const polys = stack.map((it) => footprint(it));
  const boxes = polys.map(bbox);
  const yard = yardPoly(site), house = housePoly(site);
  const out = new Map<string, number>();
  const STEP = 0.1;
  const vx = [...polys.flat(), ...house, ...yard].map((p) => p.x);
  stack.forEach((it, i) => {
    const { x0, x1 } = boxes[i];
    const cuts = [...new Set([x0, x1, ...vx.filter((v) => v > x0 && v < x1)].map((v) => Math.round(v * 1e6) / 1e6))].sort((a, b) => a - b);
    let area = 0;
    for (let c = 0; c + 1 < cuts.length; c++) {
      const n = Math.max(1, Math.ceil((cuts[c + 1] - cuts[c]) / STEP));
      const h = (cuts[c + 1] - cuts[c]) / n;
      for (let k = 0; k < n; k++) {
        const x = cuts[c] + h * (k + 0.5);
        if (x < 0 || x > site.width) continue;
        const iv = spanAt(polys[i], x);
        if (!iv) continue;
        const clipped: Iv = [Math.max(0, iv[0]), Math.min(site.depth, iv[1])];
        if (clipped[1] <= clipped[0]) continue;
        const covers: Iv[] = [];
        const hs = spanAt(house, x); if (hs) covers.push(hs);
        for (let j = i + 1; j < polys.length; j++) {
          if (x < boxes[j].x0 || x > boxes[j].x1) continue;
          const s = spanAt(polys[j], x); if (s) covers.push(s);
        }
        area += lengthOutside(clipped, covers) * h;
      }
    }
    out.set(it.id, area);
  });
  return out;
}

/** Length of a surface's outline that needs edging: not against the house and not shared with other paving. */
export function edgingLengths(items: Item[], site: Site): Map<string, number> {
  const hard = items.filter(isHard);
  const house = housePoly(site), yard = yardPoly(site);
  const out = new Map<string, number>();
  const STEP = 0.25;
  for (const it of items.filter((i) => isHard(i) || i.kind === 'bed')) {
    const poly = footprint(it);
    const others = hard.filter((h) => h.id !== it.id).map((h) => footprint(h, 0.02));
    let len = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.round(L / STEP));
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, p = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
        if (inPoly(p, house, 0.05) || !inPoly(p, yard, 0.05)) continue;
        if (it.kind === 'bed' && nearYardEdge(p, site)) continue;
        if (others.some((o) => inPoly(p, o))) continue;
        len += L / n;
      }
    }
    out.set(it.id, len);
  }
  return out;
}
const nearYardEdge = (p: Pt, s: Site) => p.x < 0.3 || p.y < 0.3 || p.x > s.width - 0.3 || p.y > s.depth - 0.3;

export const MATERIAL_LABEL: Record<Material, string> = {
  pavers: 'Concrete pavers', flagstone: 'Flagstone', concrete: 'Poured concrete', gravel: 'Compacted gravel',
};
