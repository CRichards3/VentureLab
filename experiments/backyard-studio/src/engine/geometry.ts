import type { House, Item, Pt, Side, Site } from './types';

export const rad = (d: number) => (d * Math.PI) / 180;
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

export function rotate(p: Pt, deg: number): Pt {
  const c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
  return { x: p.x * c - p.y * s, y: p.x * s + p.y * c };
}
export function toWorld(it: { x: number; y: number; rot: number }, p: Pt): Pt {
  const r = rotate(p, it.rot);
  return { x: r.x + it.x, y: r.y + it.y };
}
export function toLocal(it: { x: number; y: number; rot: number }, p: Pt): Pt {
  return rotate({ x: p.x - it.x, y: p.y - it.y }, -it.rot);
}

export function rectPoly(cx: number, cy: number, w: number, h: number, rot = 0): Pt[] {
  const a = w / 2, b = h / 2;
  return [{ x: -a, y: -b }, { x: a, y: -b }, { x: a, y: b }, { x: -a, y: b }].map((p) => toWorld({ x: cx, y: cy, rot }, p));
}

/** Polygon standing in for an ellipse, scaled so its area is exactly pi*a*b. */
export function ellipsePoly(cx: number, cy: number, w: number, h: number, rot = 0, n = 48): Pt[] {
  const k = Math.sqrt((2 * Math.PI) / (n * Math.sin((2 * Math.PI) / n)));
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    out.push(toWorld({ x: cx, y: cy, rot }, { x: Math.cos(t) * (w / 2) * k, y: Math.sin(t) * (h / 2) * k }));
  }
  return out;
}

export interface Chair { x: number; y: number; rot: number }
export const CHAIR_W = 1.6;
/** how far a pushed-in chair sticks out past the table edge */
export const CHAIR_OUT = 1.3;

/** Chairs in table-local coordinates. rot 0 = the sitter faces down (+y). */
export function chairLayout(it: Item): Chair[] {
  const n = it.seats ?? 4;
  const out: Chair[] = [];
  const o = 0.55;
  if (it.shape === 'ellipse') {
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2 - Math.PI / 2;
      out.push({ x: Math.cos(t) * (it.w / 2 + o), y: Math.sin(t) * (it.h / 2 + o), rot: (t * 180) / Math.PI + 90 });
    }
    return out;
  }
  const ends = n >= 6 ? 2 : 0;
  const long = n - ends;
  const top = Math.ceil(long / 2), bot = long - top;
  const row = (k: number, y: number, r: number) => {
    for (let i = 0; i < k; i++) out.push({ x: -it.w / 2 + (it.w * (i + 0.5)) / k, y, rot: r });
  };
  row(top, -it.h / 2 - o, 0);
  row(bot, it.h / 2 + o, 180);
  if (ends) {
    out.push({ x: -it.w / 2 - o, y: 0, rot: 270 });
    out.push({ x: it.w / 2 + o, y: 0, rot: 90 });
  }
  return out;
}

const endsSeated = (it: Item) => it.shape === 'ellipse' || (it.seats ?? 4) >= 6;

/** Solid outline used for collisions. For a dining set this includes pushed-in chairs. */
export function footprint(it: Item, grow = 0): Pt[] {
  if (it.kind === 'dining') {
    const g = CHAIR_OUT + grow;
    const w = it.w + 2 * (endsSeated(it) ? g : grow), h = it.h + 2 * g;
    return it.shape === 'ellipse' ? ellipsePoly(it.x, it.y, w, h, it.rot) : rectPoly(it.x, it.y, w, h, it.rot);
  }
  if (it.shape === 'ellipse') return ellipsePoly(it.x, it.y, it.w + 2 * grow, it.h + 2 * grow, it.rot);
  return rectPoly(it.x, it.y, it.w + 2 * grow, it.h + 2 * grow, it.rot);
}

/** Area chairs need when pulled out: `pull` feet from the table edge on every seated side. */
export function pullZone(it: Item, pull: number): Pt[] {
  const w = it.w + 2 * (endsSeated(it) ? pull : 0), h = it.h + 2 * pull;
  return it.shape === 'ellipse' ? ellipsePoly(it.x, it.y, w, h, it.rot) : rectPoly(it.x, it.y, w, h, it.rot);
}

export const TRUNK = 0.6;
export function trunkPoly(it: Item): Pt[] {
  return ellipsePoly(it.x, it.y, TRUNK * 2, TRUNK * 2, 0, 12);
}

export function bbox(poly: Pt[]) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of poly) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
  return { x0, y0, x1, y1 };
}

export function polyArea(p: Pt[]): number {
  let a = 0;
  for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i].x * q.y - q.x * p[i].y; }
  return Math.abs(a) / 2;
}

export function inPoly(p: Pt, poly: Pt[], eps = 1e-6): boolean {
  // convex test, either winding, points on the edge count as inside
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const c = ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) / (dist(a, b) || 1);
    if (Math.abs(c) <= eps) continue;
    if (sign === 0) sign = Math.sign(c);
    else if (Math.sign(c) !== sign) return false;
  }
  return true;
}

export function nearestOnSeg(p: Pt, a: Pt, b: Pt): Pt {
  const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy;
  const t = L === 0 ? 0 : clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / L, 0, 1);
  return { x: a.x + dx * t, y: a.y + dy * t };
}

export function nearestOnPoly(p: Pt, poly: Pt[]): { d: number; q: Pt } {
  let best = Infinity, q = poly[0];
  for (let i = 0; i < poly.length; i++) {
    const c = nearestOnSeg(p, poly[i], poly[(i + 1) % poly.length]);
    const d = dist(p, c);
    if (d < best) { best = d; q = c; }
  }
  return { d: best, q };
}

/** How deep two convex polygons overlap (0 when they only touch or are apart). Separating axis test. */
export function overlapDepth(a: Pt[], b: Pt[]): number {
  let depth = Infinity;
  for (const poly of [a, b]) {
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      const L = dist(p, q);
      if (L < 1e-9) continue;
      const nx = -(q.y - p.y) / L, ny = (q.x - p.x) / L;
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      for (const v of a) { const t = v.x * nx + v.y * ny; a0 = Math.min(a0, t); a1 = Math.max(a1, t); }
      for (const v of b) { const t = v.x * nx + v.y * ny; b0 = Math.min(b0, t); b1 = Math.max(b1, t); }
      const o = Math.min(a1, b1) - Math.max(a0, b0);
      if (o <= 1e-6) return 0;
      depth = Math.min(depth, o);
    }
  }
  return depth;
}

/** Shortest gap between two convex polygons with the two points that realise it. 0 when overlapping. */
export function gap(a: Pt[], b: Pt[]): { d: number; from: Pt; to: Pt } {
  if (overlapDepth(a, b) > 0) return { d: 0, from: a[0], to: a[0] };
  let best = { d: Infinity, from: a[0], to: b[0] };
  for (const p of a) { const n = nearestOnPoly(p, b); if (n.d < best.d) best = { d: n.d, from: p, to: n.q }; }
  for (const p of b) { const n = nearestOnPoly(p, a); if (n.d < best.d) best = { d: n.d, from: n.q, to: p }; }
  return best;
}

/** Distance from p along unit direction (dx,dy) to the first polygon edge, or Infinity. */
export function rayHit(p: Pt, dx: number, dy: number, polys: Pt[][]): number {
  let best = Infinity;
  for (const poly of polys) for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const ex = b.x - a.x, ey = b.y - a.y;
    const den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-12) continue;
    const t = ((a.x - p.x) * ey - (a.y - p.y) * ex) / den;
    const u = ((a.x - p.x) * dy - (a.y - p.y) * dx) / den;
    if (t > 1e-6 && u >= -1e-9 && u <= 1 + 1e-9) best = Math.min(best, t);
  }
  return best;
}

/* ---------- house and yard frame ---------- */

export const sideLength = (s: Pick<Site, 'width' | 'depth'>, side: Side) => (side === 'top' || side === 'bottom' ? s.width : s.depth);
export const sideDepth = (s: Pick<Site, 'width' | 'depth'>, side: Side) => (side === 'top' || side === 'bottom' ? s.depth : s.width);

/** u runs along the house edge (left->right or top->bottom), v runs away from it into the yard. */
export function houseToYard(site: Site, u: number, v: number): Pt {
  switch (site.house.side) {
    case 'top': return { x: u, y: v };
    case 'bottom': return { x: u, y: site.depth - v };
    case 'left': return { x: v, y: u };
    case 'right': return { x: site.width - v, y: u };
  }
}
export function yardToHouse(site: Site, p: Pt): { u: number; v: number } {
  switch (site.house.side) {
    case 'top': return { u: p.x, v: p.y };
    case 'bottom': return { u: p.x, v: site.depth - p.y };
    case 'left': return { u: p.y, v: p.x };
    case 'right': return { u: p.y, v: site.width - p.x };
  }
}

/** House outline. `outside` feet are included beyond the yard edge so the wall is always a real polygon. */
export function housePoly(site: Site, outside = 4): Pt[] {
  const h: House = site.house;
  const pts = [[h.start, -outside], [h.start + h.length, -outside], [h.start + h.length, h.projection], [h.start, h.projection]];
  return pts.map(([u, v]) => houseToYard(site, u, v));
}
export function doorPoint(site: Site, out = 0): Pt {
  return houseToYard(site, site.house.start + site.house.door, site.house.projection + out);
}
export function yardPoly(site: Pick<Site, 'width' | 'depth'>): Pt[] {
  return [{ x: 0, y: 0 }, { x: site.width, y: 0 }, { x: site.width, y: site.depth }, { x: 0, y: site.depth }];
}
export function edgeSeg(site: Pick<Site, 'width' | 'depth'>, side: Side): [Pt, Pt] {
  const { width: w, depth: d } = site;
  return side === 'top' ? [{ x: 0, y: 0 }, { x: w, y: 0 }] : side === 'bottom' ? [{ x: 0, y: d }, { x: w, y: d }]
    : side === 'left' ? [{ x: 0, y: 0 }, { x: 0, y: d }] : [{ x: w, y: 0 }, { x: w, y: d }];
}

/** Convex clip (Sutherland-Hodgman) of a polygon to a convex window. */
export function clipConvex(subject: Pt[], window: Pt[]): Pt[] {
  let out = subject;
  let area = 0;
  for (let i = 0; i < window.length; i++) { const q = window[(i + 1) % window.length]; area += window[i].x * q.y - q.x * window[i].y; }
  const s = Math.sign(area) || 1;
  for (let i = 0; i < window.length && out.length; i++) {
    const a = window[i], b = window[(i + 1) % window.length];
    const side = (p: Pt) => s * ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x));
    const next: Pt[] = [];
    for (let j = 0; j < out.length; j++) {
      const p = out[j], q = out[(j + 1) % out.length], dp = side(p), dq = side(q);
      if (dp >= 0) next.push(p);
      if ((dp > 0 && dq < 0) || (dp < 0 && dq > 0)) { const t = dp / (dp - dq); next.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }); }
    }
    out = next;
  }
  return out;
}
