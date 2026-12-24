import type { Pt } from '../engine/types';
import { rotate } from '../engine/geometry';

/** Every symbol is reduced to these, in feet, so the screen, the SVG file and the PDF draw the same lines. */
export type Cmd = ['M', number, number] | ['L', number, number] | ['C', number, number, number, number, number, number] | ['Z'];
export interface PathPrim { t: 'path'; d: Cmd[]; fill?: string; stroke?: string; w?: number; dash?: number[]; op?: number; cap?: 'round' | 'butt' }
export interface TextPrim { t: 'text'; x: number; y: number; s: string; size: number; font: 'mono' | 'sans' | 'bold'; fill: string; anchor: 'start' | 'middle' | 'end'; rot?: number; halo?: string }
export type Prim = PathPrim | TextPrim;

/** small repeatable random source, so a symbol looks the same every time it is drawn */
export function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h |= 0; h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const poly = (pts: Pt[], close = true): Cmd[] => [...pts.map((p, i): Cmd => [i ? 'L' : 'M', p.x, p.y]), ...(close ? ([['Z']] as Cmd[]) : [])];
export const line = (x1: number, y1: number, x2: number, y2: number): Cmd[] => [['M', x1, y1], ['L', x2, y2]];
const K = 0.5522847498;
export function ell(cx: number, cy: number, rx: number, ry = rx): Cmd[] {
  return [['M', cx + rx, cy], ['C', cx + rx, cy + K * ry, cx + K * rx, cy + ry, cx, cy + ry], ['C', cx - K * rx, cy + ry, cx - rx, cy + K * ry, cx - rx, cy],
    ['C', cx - rx, cy - K * ry, cx - K * rx, cy - ry, cx, cy - ry], ['C', cx + K * rx, cy - ry, cx + rx, cy - K * ry, cx + rx, cy], ['Z']];
}
export function box(x: number, y: number, w: number, h: number, r = 0): Cmd[] {
  if (r <= 0) return poly([{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }]);
  const k = r * (1 - K), X = x + w, Y = y + h;
  return [['M', x + r, y], ['L', X - r, y], ['C', X - k, y, X, y + k, X, y + r], ['L', X, Y - r], ['C', X, Y - k, X - k, Y, X - r, Y], ['L', x + r, Y], ['C', x + k, Y, x, Y - k, x, Y - r], ['L', x, y + r], ['C', x, y + k, x + k, y, x + r, y], ['Z']];
}
/** closed smooth curve through points (Catmull-Rom) */
export function smooth(p: Pt[]): Cmd[] {
  const n = p.length, out: Cmd[] = [['M', p[0].x, p[0].y]];
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n];
    out.push(['C', b.x + (c.x - a.x) / 6, b.y + (c.y - a.y) / 6, c.x - (d.x - b.x) / 6, c.y - (d.y - b.y) / 6, c.x, c.y]);
  }
  out.push(['Z']);
  return out;
}

export function moveCmds(d: Cmd[], tx: number, ty: number, rot = 0): Cmd[] {
  const f = (x: number, y: number) => { const r = rot ? rotate({ x, y }, rot) : { x, y }; return [r.x + tx, r.y + ty] as const; };
  return d.map((c): Cmd => (c[0] === 'Z' ? c : c[0] === 'C' ? ['C', ...f(c[1], c[2]), ...f(c[3], c[4]), ...f(c[5], c[6])] : [c[0], ...f(c[1], c[2])]));
}
export function place(prims: Prim[], tx: number, ty: number, rot = 0): Prim[] {
  return prims.map((p) => {
    if (p.t === 'path') return { ...p, d: moveCmds(p.d, tx, ty, rot) };
    const r = rotate({ x: p.x, y: p.y }, rot);
    return { ...p, x: r.x + tx, y: r.y + ty, rot: (p.rot ?? 0) + rot };
  });
}

const f3 = (n: number) => String(Math.round(n * 1000) / 1000);
export const dAttr = (d: Cmd[]) => d.map((c) => c[0] + c.slice(1).map((v) => f3(v as number)).join(' ')).join('');
