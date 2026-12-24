type V3 = [number, number, number];
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), gam = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
export const hexToRgb = (h: string): V3 => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) as V3;
export const rgbToHex = (c: V3) => '#' + c.map(v => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
function toLab(h: string): V3 {
  const [r, g, b] = hexToRgb(h).map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function fromLab([L, a, b]: V3) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return rgbToHex([gam(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), gam(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), gam(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)]);
}
export function mix(a: string, b: string, t: number) { const x = toLab(a), y = toLab(b); return fromLab([0, 1, 2].map(i => x[i] + (y[i] - x[i]) * t) as V3); }
export function ramp(stops: string[], t: number) {
  const u = Math.max(0, Math.min(1, t)) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(u));
  return mix(stops[i], stops[i + 1], u - i);
}
/** scale lightness, keep hue */
export function shade(h: string, f: number) { const [L, a, b] = toLab(h); return fromLab([Math.min(1, L * f), a * (f < 1 ? 0.96 : 1), b * (f < 1 ? 0.96 : 1)]); }
export const luminance = (h: string) => { const [r, g, b] = hexToRgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a: string, b: string) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** whichever of the candidates reads best on bg */
export const best = (bg: string, ...c: string[]) => c.slice().sort((p, q) => contrast(bg, q) - contrast(bg, p))[0];
/** first candidate that clears 4.5:1 on bg, else the best of them */
export const readable = (bg: string, ...c: string[]) => c.find(x => contrast(bg, x) >= 4.5) ?? best(bg, ...c);

/** The colour we want if it can be seen on this ground, otherwise the fallback. */
export const wanted = (bg: string, want: string, or: string, min = 2.4) => (contrast(bg, want) >= min ? want : or);
