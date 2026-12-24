type Stretch = 'extra-condensed' | 'condensed' | 'semi-condensed' | 'normal' | 'semi-expanded' | 'expanded';
const STEPS: Stretch[] = ['expanded', 'semi-expanded', 'normal', 'semi-condensed', 'condensed', 'extra-condensed'];
export const SANS = '"Archivo Variable"';
export const MONO = '"Martian Mono Variable"';

export function setFont(ctx: CanvasRenderingContext2D, px: number, weight = 700, stretch: Stretch = 'normal', family = SANS) {
  ctx.font = `${weight} ${px}px ${family}`;
  (ctx as any).fontStretch = stretch;
}
/** Choose the widest cut of the typeface that fits, then scale to fill `width` exactly. */
export function fitLine(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, px: number, weight = 850, fill = true) {
  let chosen: Stretch = 'extra-condensed';
  for (const s of STEPS) { setFont(ctx, px, weight, s); if (ctx.measureText(text).width <= width) { chosen = s; break; } }
  setFont(ctx, px, weight, chosen);
  const w = ctx.measureText(text).width;
  const k = fill ? Math.min(width / w, 1.12) : Math.min(1, width / w);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, 1); ctx.fillText(text, 0, 0); ctx.restore();
  return w * k;
}
export function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const words = text.split(' '), lines: string[] = []; let cur = '';
  for (const w of words) { const n = cur ? cur + ' ' + w : w; if (ctx.measureText(n).width > width && cur) { lines.push(cur); cur = w; } else cur = n; }
  if (cur) lines.push(cur);
  // avoid a one-word last line by rebalancing
  if (lines.length > 1 && !lines[lines.length - 1].includes(' ')) {
    const prev = lines[lines.length - 2].split(' ');
    if (prev.length > 2) { lines[lines.length - 1] = prev.pop() + ' ' + lines[lines.length - 1]; lines[lines.length - 2] = prev.join(' '); }
  }
  return lines;
}
