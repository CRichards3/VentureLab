import type { Pt, Run, Segment, Site } from './types';
import { uid } from './units';

export const dist = (a: Pt, b: Pt) => Math.hypot(b.x - a.x, b.y - a.y);
export const lerp = (a: Pt, b: Pt, t: number): Pt => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
export const heading = (a: Pt, b: Pt) => Math.atan2(b.y - a.y, b.x - a.x);
const norm = (r: number) => { while (r > Math.PI) r -= 2 * Math.PI; while (r <= -Math.PI) r += 2 * Math.PI; return r; };
export const deg = (r: number) => (r * 180) / Math.PI;
export const rad = (d: number) => (d * Math.PI) / 180;

export const newSegment = (p: Partial<Segment> = {}): Segment => ({ id: uid('s'), slopePct: 0, grade: 'rack', tearOut: 'none', ...p });
export const segEnds = (run: Run, i: number): [Pt, Pt] => [run.points[i]!, run.points[(i + 1) % run.points.length]!];
export const segLength = (run: Run, i: number) => { const [a, b] = segEnds(run, i); return dist(a, b); };

/** Turn at node i in degrees: + is right (clockwise on screen), 0 is straight on. Null at open ends. */
export function turnAt(run: Run, i: number): number | null {
  const n = run.points.length;
  if (!run.closed && (i <= 0 || i >= n - 1)) return null;
  const p = run.points[(i - 1 + n) % n]!, c = run.points[i]!, q = run.points[(i + 1) % n]!;
  return deg(norm(heading(c, q) - heading(p, c)));
}

/** Set an exact length: everything downstream moves with it, so later lengths and angles are kept. */
export function setSegmentLength(run: Run, i: number, len: number): Run {
  const [a, b] = segEnds(run, i);
  if (run.closed && i === run.segments.length - 1) return run; // the closing side is whatever is left
  const h = heading(a, b), t = { x: a.x + Math.cos(h) * len, y: a.y + Math.sin(h) * len };
  const dx = t.x - b.x, dy = t.y - b.y;
  return { ...run, points: run.points.map((p, k) => (k > i ? { x: p.x + dx, y: p.y + dy } : p)) };
}
/** Set the turn at node i: everything downstream rotates about that node. */
export function setTurn(run: Run, i: number, turnDeg: number): Run {
  const cur = turnAt(run, i);
  if (cur === null) return run;
  const r = rad(turnDeg - cur), o = run.points[i]!, c = Math.cos(r), s = Math.sin(r);
  return { ...run, points: run.points.map((p, k) => (k > i ? { x: o.x + (p.x - o.x) * c - (p.y - o.y) * s, y: o.y + (p.x - o.x) * s + (p.y - o.y) * c } : p)) };
}
/** Next point when adding a segment by numbers. */
export function nextPoint(run: Run | null, len: number, turnDeg: number): Pt {
  if (!run || run.points.length === 0) return { x: len, y: 0 };
  const n = run.points.length, last = run.points[n - 1]!;
  const h = (n > 1 ? heading(run.points[n - 2]!, last) : 0) + rad(turnDeg);
  return { x: last.x + Math.cos(h) * len, y: last.y + Math.sin(h) * len };
}
/** Snap a dragged/tapped point: whole feet and 15 degree steps relative to the previous side. */
export function snapPoint(prev: Pt, raw: Pt, base: number, on: boolean): Pt {
  if (!on) return raw;
  const step = Math.PI / 12, h = heading(prev, raw), rel = Math.round((h - base) / step) * step;
  const close = Math.abs(norm(h - base - rel)) < rad(5), a = close ? base + rel : h;
  const L = Math.max(1, Math.round(dist(prev, raw)));
  return { x: prev.x + Math.cos(a) * L, y: prev.y + Math.sin(a) * L };
}
export interface Box { x: number; y: number; w: number; h: number }
export function bounds(site: Site, withBg = false): Box {
  const xs: number[] = [], ys: number[] = [];
  site.runs.forEach(r => r.points.forEach(p => { xs.push(p.x); ys.push(p.y); }));
  site.obstacles.forEach(o => { xs.push(o.x); ys.push(o.y); });
  if (withBg && site.background) { const b = site.background; xs.push(b.x, b.x + b.w * b.ftPerPx); ys.push(b.y, b.y + b.h * b.ftPerPx); }
  if (!xs.length) return { x: 0, y: 0, w: 60, h: 40 };
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}
/** Project a point on a segment, returning distance along it and off it. */
export function project(a: Pt, b: Pt, p: Pt): { t: number; along: number; off: number } {
  const L = dist(a, b) || 1e-9;
  const t = Math.min(1, Math.max(0, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (L * L)));
  return { t, along: t * L, off: dist(p, lerp(a, b, t)) };
}
