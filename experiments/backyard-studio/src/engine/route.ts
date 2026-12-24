import type { Item, Pt, Site } from './types';
import { bbox, dist, doorPoint, footprint, housePoly, inPoly, nearestOnPoly, rayHit, trunkPoly, yardPoly } from './geometry';

export interface Route { path: Pt[]; width: number; pinch: [Pt, Pt] | null }

/** Things you walk around: furniture, fire, trunks, beds, the house. Paving, lawn and pergolas are walked over or under. */
export function obstacles(items: Item[], site: Site): { id: string; poly: Pt[] }[] {
  const out = [{ id: 'house', poly: housePoly(site) }];
  for (const it of items) {
    if (it.kind === 'dining' || it.kind === 'seating' || it.kind === 'firepit' || it.kind === 'bed') out.push({ id: it.id, poly: footprint(it) });
    if (it.kind === 'tree') out.push({ id: it.id, poly: trunkPoly(it) });
  }
  return out;
}

export interface Field { nx: number; ny: number; step: number; c: Float32Array; polys: Pt[][]; site: Site }

/** Clearance to the nearest obstacle at every grid point, capped at CAP feet. */
const CAP = 2.5;
export function clearanceField(items: Item[], site: Site, step = 0.25): Field {
  const obs = obstacles(items, site).map((o) => o.poly);
  const nx = Math.floor(site.width / step) + 1, ny = Math.floor(site.depth / step) + 1;
  const c = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = i * step, y = j * step;
    c[j * nx + i] = Math.min(CAP, x, y, site.width - x, site.depth - y);
  }
  for (const poly of obs) {
    const b = bbox(poly);
    const i0 = Math.max(0, Math.floor((b.x0 - CAP) / step)), i1 = Math.min(nx - 1, Math.ceil((b.x1 + CAP) / step));
    const j0 = Math.max(0, Math.floor((b.y0 - CAP) / step)), j1 = Math.min(ny - 1, Math.ceil((b.y1 + CAP) / step));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const p = { x: i * step, y: j * step }, k = j * nx + i;
      if (c[k] <= 0) continue;
      const d = inPoly(p, poly) ? 0 : nearestOnPoly(p, poly).d;
      if (d < c[k]) c[k] = d;
    }
  }
  return { nx, ny, step, c, polys: [...obs, yardPoly(site)], site };
}

/**
 * Widest practical way from the back door to a target. Tries the full walkway width first, then narrower
 * widths until a route exists, and measures the tightest point along it.
 */
export function routeTo(f: Field, targets: Pt[] | Pt[][], walkway: number, reach = 2.5): Route | null {
  const { nx, ny, step } = f;
  const start = doorPoint(f.site, Math.min(1.5, walkway / 2));
  const si = Math.round(start.x / step), sj = Math.round(start.y / step);
  if (si < 0 || sj < 0 || si >= nx || sj >= ny) return null;
  const list = (Array.isArray(targets[0]) ? targets : [targets]) as Pt[][];
  const goal = new Uint8Array(nx * ny);
  let any = false;
  for (const target of list) { const tb = bbox(target); for (let j = Math.max(0, Math.floor((tb.y0 - reach) / step)); j <= Math.min(ny - 1, Math.ceil((tb.y1 + reach) / step)); j++)
    for (let i = Math.max(0, Math.floor((tb.x0 - reach) / step)); i <= Math.min(nx - 1, Math.ceil((tb.x1 + reach) / step)); i++) {
      if (inPoly({ x: i * step, y: j * step }, target) || nearestOnPoly({ x: i * step, y: j * step }, target).d <= reach) { goal[j * nx + i] = 1; any = true; }
    } }
  if (!any) return null;
  const half = walkway / 2;
  for (let need = half; need >= 0.25; need -= 0.125) {
    const path = search(f, si, sj, goal, need - step / 2);
    if (path) return measure(f, path, walkway);
  }
  return null;
}

function search(f: Field, si: number, sj: number, goal: Uint8Array, need: number): Pt[] | null {
  const { nx, ny, step, c } = f;
  const N = nx * ny, D = new Float32Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1);
  const s = sj * nx + si;
  // bucket queue keeps this fast enough to run while dragging
  const buckets: number[][] = [[s]];
  D[s] = 0;
  const NB = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]];
  for (let b = 0; b < buckets.length; b++) {
    const q = buckets[b];
    if (!q) continue;
    for (const k of q) {
      if (D[k] !== b) continue;
      if (goal[k] && c[k] >= need) {
        const path: Pt[] = [];
        for (let m = k; m !== -1; m = prev[m]) path.push({ x: (m % nx) * step, y: Math.floor(m / nx) * step });
        return path.reverse();
      }
      const i = k % nx, j = (k - i) / nx;
      for (const [dx, dy, w] of NB) {
        const a = i + dx, e = j + dy;
        if (a < 0 || e < 0 || a >= nx || e >= ny) continue;
        const m = e * nx + a, nd = b + w;
        if (c[m] < need || nd >= D[m]) continue;
        D[m] = nd; prev[m] = k;
        (buckets[nd] ??= []).push(m);
      }
    }
  }
  return null;
}

function measure(f: Field, path: Pt[], walkway: number): Route {
  let width = Infinity, pinch: [Pt, Pt] | null = null;
  for (const p of path) {
    let near = { d: Infinity, q: p };
    for (const poly of f.polys) { const n = nearestOnPoly(p, poly); if (n.d < near.d) near = n; }
    if (near.d > walkway || near.d < 1e-6) continue;
    const ux = (p.x - near.q.x) / near.d, uy = (p.y - near.q.y) / near.d;
    const far = rayHit(p, ux, uy, f.polys);
    const w = near.d + far;
    if (w < width) { width = w; pinch = [near.q, { x: p.x + ux * far, y: p.y + uy * far }]; }
  }
  return { path: simplify(path, f), width, pinch };
}

/** Straighten the staircase: skip points while the direct line keeps its clearance. */
function simplify(path: Pt[], f: Field): Pt[] {
  if (path.length < 3) return path;
  const need = Math.min(...path.map((p) => at(f, p))) - 0.02;
  const out = [path[0]];
  let i = 0;
  while (i < path.length - 1) {
    let j = path.length - 1;
    for (; j > i + 1; j--) if (clearLine(f, path[i], path[j], need)) break;
    out.push(path[j]); i = j;
  }
  return out;
}
const at = (f: Field, p: Pt) => f.c[Math.round(p.y / f.step) * f.nx + Math.round(p.x / f.step)];
function clearLine(f: Field, a: Pt, b: Pt, need: number) {
  const n = Math.ceil(dist(a, b) / (f.step / 2));
  for (let k = 0; k <= n; k++) if (at(f, { x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n }) < need) return false;
  return true;
}
