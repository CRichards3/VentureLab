import type { Format, Rect } from './types';
import { FRAME } from './types';

/** Design space: the short side is always 1080 units, whatever the output size. */
export interface Frame { format: Format; W: number; H: number; tall: boolean; wide: boolean; square: boolean;
  /** Every word must sit in here: clear of TikTok, Reels and Shorts buttons on tall formats. */
  safe: Rect }
export function frameFor(format: Format): Frame {
  const { W, H } = FRAME[format];
  const safe = format === '9:16' ? { x: 84, y: 236, w: 868, h: 1230 } : format === '4:5' ? { x: 72, y: 84, w: 936, h: 1182 } : format === '1:1' ? { x: 68, y: 68, w: 944, h: 944 } : { x: 104, y: 88, w: 1712, h: 904 };
  return { format, W, H, tall: format === '9:16' || format === '4:5', wide: format === '16:9', square: format === '1:1', safe };
}
export const inset = (r: Rect, dx: number, dy = dx): Rect => ({ x: r.x + dx, y: r.y + dy, w: r.w - 2 * dx, h: r.h - 2 * dy });
export const right = (r: Rect) => r.x + r.w;
export const bottom = (r: Rect) => r.y + r.h;

export interface Split { text: Rect; art: Rect; stacked: boolean }
/**
 * Where words go and where the product goes. Tall frames stack them, wide frames put them side by side, and a
 * square frame decides from the shape of the product: a lamp gets a column, a shoe gets a band.
 * `share` is the part given to the words. `flip` puts them after the product instead of before it.
 */
export function split(f: Frame, share: number, aspect = 1, flip = false): Split {
  const s = f.safe, gap = 40;
  if (f.wide || (f.square && aspect < 0.82)) {
    const k = f.wide ? Math.min(0.5, share + 0.06) : Math.min(0.54, share + 0.12), tw = (s.w - gap) * k, ax = s.w - tw - gap, over = f.wide ? 40 : 34;
    const text = { x: flip ? s.x + ax + gap : s.x, y: s.y, w: tw, h: s.h };
    const art = { x: flip ? s.x - over : s.x + tw + gap, y: s.y - over, w: ax + over, h: s.h + 2 * over };
    return { text, art, stacked: false };
  }
  const th = (s.h - gap) * share, foot = f.format === '9:16' ? 1700 : f.H - 60, x = f.format === '9:16' ? 50 : 44;
  if (!flip) return { text: { x: s.x, y: s.y, w: s.w, h: th }, art: { x, y: s.y + th + gap, w: f.W - 2 * x, h: foot - (s.y + th + gap) }, stacked: true };
  const ty = bottom(s) - th; return { text: { x: s.x, y: ty, w: s.w, h: th }, art: { x, y: f.format === '9:16' ? 170 : 60, w: f.W - 2 * x, h: ty - gap - (f.format === '9:16' ? 170 : 60) }, stacked: true };
}
