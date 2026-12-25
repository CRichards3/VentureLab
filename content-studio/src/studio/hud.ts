/** Flat graphics drawn over the 3D picture. Every piece of text reports its box, so QA can check safe zones and overlaps. */
import { SAFE, type Chunk } from './episode.ts';
export interface Style { font: string; size: number; weight?: number; color?: string; align?: CanvasTextAlign; alpha?: number; stretch?: string; shadow?: number; fit?: number; stroke?: string; strokeW?: number; track?: number; free?: boolean }
export interface Box { text: string; x: number; y: number; w: number; h: number; free: boolean }
export class Hud {
  boxes: Box[] = [];
  constructor(public c: CanvasRenderingContext2D, public W: number, public H: number) {}
  reset() { this.boxes = []; const c = this.c; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.shadowColor = 'transparent'; c.shadowBlur = 0; c.textBaseline = 'alphabetic'; }
  font(s: Style, size = s.size) { this.c.font = `${s.weight ?? 700} ${size}px ${s.font}`; (this.c as any).fontStretch = s.stretch ?? 'normal'; (this.c as any).letterSpacing = `${(s.track ?? 0) * size}px`; }
  width(t: string, s: Style) { this.font(s); return this.c.measureText(t).width; }
  /** Draw one line. `fit` shrinks it to a maximum width. Returns the drawn width. */
  text(t: string, x: number, y: number, s: Style): number {
    const a = s.alpha ?? 1; if (a <= 0 || !t) return 0; const c = this.c; c.save(); let size = s.size; this.font(s, size); let w = c.measureText(t).width; if (s.fit && w > s.fit) { size *= s.fit / w; this.font(s, size); w = c.measureText(t).width; }
    c.globalAlpha *= a; c.textAlign = s.align ?? 'left'; if (s.shadow) { c.shadowColor = `rgba(0,0,0,${s.shadow})`; c.shadowBlur = size * .35; c.shadowOffsetY = size * .03; }
    if (s.stroke) { c.strokeStyle = s.stroke; c.lineWidth = s.strokeW ?? size * .16; c.lineJoin = 'round'; c.strokeText(t, x, y); } c.fillStyle = s.color ?? '#fff'; c.fillText(t, x, y); c.restore();
    const x0 = s.align === 'center' ? x - w / 2 : s.align === 'right' ? x - w : x; if (a > .5) this.boxes.push({ text: t, x: x0, y: y - size * .74, w, h: size * .78, free: !!s.free }); return w;
  }
  /** Soft darkening behind type, top or bottom, so numbers stay readable over any picture. */
  scrim(y0: number, y1: number, color: string, alpha: number) { if (alpha <= 0) return; const g = this.c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(${color},${alpha})`); g.addColorStop(.5, `rgba(${color},${alpha * .55})`); g.addColorStop(1, `rgba(${color},0)`); this.c.fillStyle = g; this.c.fillRect(0, Math.min(y0, y1), this.W, Math.abs(y1 - y0)); }
  /** A measuring line that grows from its middle, with end ticks. */
  rule(ax: number, ay: number, bx: number, by: number, k: number, color = '#fff', w = 5) { if (k <= 0) return; const c = this.c, mx = (ax + bx) / 2, my = (ay + by) / 2, L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L, h = L / 2 * k; c.save(); c.strokeStyle = color; c.lineWidth = w; c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 10; c.beginPath(); c.moveTo(mx - ux * h, my - uy * h); c.lineTo(mx + ux * h, my + uy * h); for (const s of [-1, 1]) { const px = mx + s * ux * h, py = my + s * uy * h; c.moveTo(px - uy * 16, py + ux * 16); c.lineTo(px + uy * 16, py - ux * 16); } c.stroke(); c.restore(); }
}
export interface CaptionStyle { font: string; weight: number; size: number; hot: string; stretch?: string; y: number; upper?: boolean }
/** Burned-in captions: one short phrase at a time, the spoken word picked out in the channel colour. */
export function drawCaption(h: Hud, list: Chunk[], t: number, s: CaptionStyle) {
  const k = list.findIndex(c => t >= c.t0 && t < c.t1); if (k < 0) return; const ch = list[k], c = h.c; const st: Style = { font: s.font, size: s.size, weight: s.weight, stretch: s.stretch };
  const pop = Math.min(1, (t - ch.t0) / .1), max = SAFE.right - SAFE.left; const words = ch.words.map(w => ({ ...w, w: s.upper ? w.w.toUpperCase() : w.w }));
  h.font(st); const sp = c.measureText(' ').width, wd = words.map(w => c.measureText(w.w).width), rows: number[][] = [[]]; let rw = 0; words.forEach((_, i) => { if (rw && rw + wd[i] > max) { rows.push([]); rw = 0; } rows[rows.length - 1].push(i); rw += wd[i] + sp; });
  const lh = s.size * 1.08, cx = (SAFE.left + SAFE.right) / 2, y0 = s.y - (rows.length - 1) * lh / 2; let hot = 0; words.forEach((w, i) => { if (t >= w.t) hot = i; });
  c.save(); c.globalAlpha = .4 + .6 * pop; const z = .94 + .06 * pop; c.translate(cx, s.y); c.scale(z, z); c.translate(-cx, -s.y);
  const own = h.boxes.length;
  rows.forEach((r, ri) => { const tot = r.reduce((a, i) => a + wd[i], 0) + sp * (r.length - 1); let x = cx - tot / 2; const y = y0 + ri * lh; for (const i of r) { h.text(words[i].w, x, y, { ...st, color: i === hot ? s.hot : '#fff', stroke: 'rgba(12,14,18,.86)', strokeW: s.size * .2, shadow: .35, free: true }); x += wd[i] + sp; } });
  c.restore(); h.boxes.length = own; h.boxes.push({ text: 'CAPTION ' + words.map(w => w.w).join(' '), x: cx - max / 2, y: y0 - s.size * .8, w: max, h: lh * rows.length, free: false });
}
