export type RGB = [number, number, number];
export const hex = (h: string): RGB => { const s = h.replace('#', ''); const f = s.length === 3 ? s.split('').map((c) => c + c).join('') : s; return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0) as RGB; };
export const toHex = (c: RGB) => '#' + c.map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');
export const mix = (a: string, b: string, t: number) => { const A = hex(a), B = hex(b); return toHex([0, 1, 2].map((i) => A[i]! + (B[i]! - A[i]!) * t) as RGB); };
export const rgba = (h: string, a: number) => { const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a})`; };
export const lum = (h: string) => { const [r, g, b] = hex(h).map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }) as RGB; return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** Preferred colour if it is readable on bg, else near-black or near-white, whichever reads better. */
export const inkOn = (bg: string, prefer?: string, min = 4.5) => {
  if (prefer && contrast(bg, prefer) >= min) return prefer;
  return contrast(bg, '#111315') >= contrast(bg, '#ffffff') ? '#111315' : '#ffffff';
};
/** Push fg towards black/white until it reaches the ratio on bg, keeping its hue. */
export const readable = (fg: string, bg: string, min = 4.5) => {
  if (contrast(fg, bg) >= min) return fg;
  const target = lum(bg) > 0.18 ? '#000000' : '#ffffff';
  for (let t = 0.1; t <= 1; t += 0.1) { const c = mix(fg, target, t); if (contrast(c, bg) >= min) return c; }
  return target;
};
