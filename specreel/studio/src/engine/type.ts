import { clamp, ease, seg, spring } from './easing';
import { fitText, wrap } from './text';
import type { Rect } from './types';

export interface Face { family: string; weight: number; italic?: boolean; upper?: boolean; /** letterspacing in em */ track?: number; lead?: number; /** baseline of capitals inside the line box, em */ cap?: number }
export type Ctx = CanvasRenderingContext2D;
const css = (f: Face, size: number) => `${f.italic ? 'italic ' : ''}${f.weight} ${size}px "${f.family}", sans-serif`;
let probe: Ctx | null = null;
const mctx = () => (probe ??= document.createElement('canvas').getContext('2d')!);
export function setFont(c: Ctx, f: Face, size: number) { c.font = css(f, size); (c as unknown as { letterSpacing: string }).letterSpacing = `${(f.track ?? 0) * size}px`; c.textBaseline = 'alphabetic'; c.textAlign = 'left'; }
export function widthOf(s: string, f: Face, size: number) { const c = mctx(); setFont(c, f, size); return c.measureText(f.upper ? s.toUpperCase() : s).width - (f.track ?? 0) * size; }
export interface Line { s: string; x: number; y: number; w: number }
export interface Block { lines: Line[]; size: number; face: Face; box: Rect; lead: number; align: Align }
export type Align = 'left' | 'center' | 'right';
export interface Opt { max: number; min?: number; lines?: number; align?: Align; valign?: 'top' | 'middle' | 'bottom'; shrink?: boolean }
const memo = new Map<string, Block>();
/** Fits text into a rectangle: largest size that fits, balanced lines. If even the smallest size is too long it is cut with an ellipsis rather than spilling. */
export function block(text: string, face: Face, r: Rect, o: Opt): Block {
  const key = JSON.stringify([text, face, r, o]); const hit = memo.get(key); if (hit) return hit;
  const s = (face.upper ? text.toUpperCase() : text).trim(), f0 = { ...face, upper: false }, lead = face.lead ?? 1.05, min = Math.min(o.min ?? 26, o.max);
  const m = (t: string, f: { size: number }) => widthOf(t, f0, f.size);
  const fit = fitText(s, { family: face.family, weight: face.weight }, { maxW: r.w, maxH: r.h, max: o.max, min, lines: o.lines ?? 3, leading: lead }, m);
  // one line of something short (a price, a unit, a button) is made smaller rather than cut
  if (!fit.fits && (o.lines ?? 3) === 1 && s.length < 26) { let z = min; while (z > 14 && widthOf(s, f0, z) > r.w) z *= 0.96; if (widthOf(s, f0, z) <= r.w) Object.assign(fit, { size: z, lines: [s], fits: true }); }
  let ls = fit.lines;
  if (!fit.fits) { const n = Math.max(1, Math.min(o.lines ?? 3, Math.floor(r.h / (min * lead)) || 1)); ls = wrap(s, r.w, (t) => widthOf(t, f0, fit.size)).slice(0, n); ls = ls.map((l, i) => { const cut = i === n - 1 && fit.lines.length > n; let t = cut ? l + '…' : l; while (widthOf(t, f0, fit.size) > r.w && t.length > 2) t = t.replace(/.?…?$/, '').trimEnd() + '…'; return t; }); }
  const lh = fit.size * lead, h = ls.length * lh, w = Math.max(0, ...ls.map((l) => widthOf(l, f0, fit.size))), y0 = o.valign === 'bottom' ? r.y + r.h - h : o.valign === 'middle' ? r.y + (r.h - h) / 2 : r.y, a = o.align ?? 'left', asc = (lh - fit.size) / 2 + fit.size * (0.5 + (face.cap ?? 0.7) / 2);
  const lines = ls.map((l, i) => { const lw = widthOf(l, f0, fit.size); return { s: l, w: lw, x: a === 'left' ? r.x : a === 'right' ? r.x + r.w - lw : r.x + (r.w - lw) / 2, y: y0 + i * lh + asc }; });
  const b: Block = { lines, size: fit.size, face: f0, lead: lh, align: a, box: { x: a === 'left' ? r.x : a === 'right' ? r.x + r.w - w : r.x + (r.w - w) / 2, y: y0, w, h } };
  if (memo.size > 600) memo.clear(); memo.set(key, b); return b;
}
export type Anim = 'none' | 'rise' | 'fade' | 'words' | 'chars' | 'slam' | 'type' | 'drop' | 'wipe';
/**
 * Draws a block at time t (seconds since it should start). Negative t draws nothing.
 *  rise: each line slides up from behind its own baseline · words: soft word-by-word · chars: springy letters
 *  slam: lands from large · type: typed with a caret · drop: letters fall in · wipe: revealed left to right
 */
export function paint(c: Ctx, b: Block, color: string | CanvasGradient, t: number, anim: Anim = 'rise', o: { stagger?: number; dur?: number; amp?: number; stroke?: { color: string; w: number } } = {}) {
  if (t < 0 || !b.lines.length) return; c.save(); setFont(c, b.face, b.size); c.fillStyle = color; const put = (s: string, x: number, y: number) => { if (o.stroke) { c.lineJoin = 'round'; c.lineWidth = o.stroke.w; c.strokeStyle = o.stroke.color; c.strokeText(s, x, y); } c.fillText(s, x, y); };
  const ga = c.globalAlpha, D = o.dur ?? 0.7;
  if (anim === 'none') { for (const l of b.lines) put(l.s, l.x, l.y); c.restore(); return; }
  if (anim === 'slam') { const p = clamp(t / 0.22), k = 1 + (1 - ease.outCubic(p)) * 0.7, cx = b.box.x + b.box.w / 2, cy = b.box.y + b.box.h / 2, sh = t < 0.42 ? Math.sin(t * 90) * 5 * (1 - t / 0.42) * (o.amp ?? 1) : 0; c.globalAlpha = ga * clamp(t / 0.08); c.translate(cx + sh, cy); c.scale(k, k); c.translate(-cx, -cy); for (const l of b.lines) put(l.s, l.x, l.y); c.restore(); return; }
  let idx = 0;
  b.lines.forEach((l, i) => {
    if (anim === 'rise' || anim === 'wipe') { const p = seg(t, i * (o.stagger ?? 0.08), D, ease.swift); if (p <= 0) return; c.save(); c.beginPath(); const pad = b.size * 0.25; if (anim === 'rise') { c.rect(l.x - pad, l.y - b.size * 1.02, l.w + pad * 2, b.size * 1.34); c.clip(); put(l.s, l.x, l.y + (1 - p) * b.size * 1.25); } else { c.rect(l.x - pad, l.y - b.size * 1.1, (l.w + pad * 2) * p, b.size * 1.5); c.clip(); put(l.s, l.x, l.y); } c.restore(); return; }
    if (anim === 'fade') { const p = seg(t, i * (o.stagger ?? 0.08), D, ease.outCubic); c.globalAlpha = ga * p; put(l.s, l.x, l.y + (1 - p) * 18); return; }
    if (anim === 'type') { const all = b.lines.slice(0, i).reduce((n, x) => n + x.s.length, 0), k = Math.floor(t / (o.stagger ?? 0.028)) - all; if (k <= 0) return; put(l.s.slice(0, k), l.x, l.y); if (k < l.s.length) { const w = widthOf(l.s.slice(0, k), b.face, b.size); c.fillRect(l.x + w + b.size * 0.08, l.y - b.size * 0.72, b.size * 0.5, b.size * 0.8); } return; }
    // words / chars / drop: positions come from measuring prefixes so kerning is kept
    const parts = anim === 'words' ? l.s.split(/(?<= )/) : [...l.s]; let pre = '';
    for (const g of parts) { const x = l.x + (pre ? widthOf(pre + g, b.face, b.size) - widthOf(g, b.face, b.size) : 0); pre += g; if (!g.trim()) continue; const tt = t - idx++ * (o.stagger ?? (anim === 'words' ? 0.07 : 0.03)); if (tt <= 0) continue;
      if (anim === 'words') { const p = ease.outCubic(clamp(tt / D)); c.globalAlpha = ga * p; put(g, x, l.y + (1 - p) * b.size * 0.28); continue; }
      const s = spring(tt, anim === 'drop' ? 2.6 : 3, 0.5), gw = widthOf(g, b.face, b.size); c.save(); c.globalAlpha = ga * clamp(tt / 0.07); if (anim === 'chars') { c.translate(x + gw / 2, l.y - b.size * 0.3); c.scale(s, s); c.rotate((1 - s) * 0.25 * (o.amp ?? 1)); c.translate(-(x + gw / 2), -(l.y - b.size * 0.3)); put(g, x, l.y); } else { put(g, x, l.y - (1 - s) * b.size * 1.6 * (o.amp ?? 1)); } c.restore(); }
  }); c.restore();
}
export const under = (b: Block, gap: number, h: number, r: Rect): Rect => ({ x: r.x, y: b.box.y + b.box.h + gap, w: r.w, h });
export function rrect(c: Ctx, r: Rect, rad: number) { c.beginPath(); c.roundRect(r.x, r.y, r.w, r.h, Math.min(rad, r.w / 2, r.h / 2)); }
export function rule(c: Ctx, x: number, y: number, w: number, p: number, color: string, lw = 3) { if (p <= 0) return; c.fillStyle = color; c.fillRect(x, y - lw / 2, w * p, lw); }
