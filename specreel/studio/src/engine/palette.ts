import { contrast, hex, lum, mix, toHex, type RGB } from './color';
/** OKLCH helpers: light, colourfulness and hue behave the way the eye expects, unlike HSL. */
const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), gam = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
export function toLch(h: string): [number, number, number] { const [r, g, b] = hex(h).map((v) => lin(v / 255)) as RGB; const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b); const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s; return [L, Math.hypot(A, B), (Math.atan2(B, A) * 180) / Math.PI]; }
export function lch(L: number, C: number, H: number): string {
  for (let c = C; ; c -= 0.006) { const a = Math.max(0, c) * Math.cos((H * Math.PI) / 180), b = Math.max(0, c) * Math.sin((H * Math.PI) / 180); const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3; const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]; if (c <= 0 || rgb.every((v) => v > -0.002 && v < 1.002)) return toHex(rgb.map((v) => gam(Math.max(0, Math.min(1, v))) * 255) as RGB); }
}
export interface Palette { /** main colour of the product */ main: string; /** most vivid colour on it, if any */ vivid: string; /** true when the product is black, white or grey */ neutral: boolean; dark: boolean; light: boolean; swatches: { color: string; share: number }[] }
/** Reads the colours of the product itself (opaque pixels only). `data` is RGBA. */
export function extract(data: Uint8ClampedArray): Palette {
  const bins = new Map<number, [number, number, number, number]>(); let n = 0;
  for (let i = 0; i < data.length; i += 4) { if (data[i + 3]! < 200) continue; const k = ((data[i]! >> 5) << 6) | ((data[i + 1]! >> 5) << 3) | (data[i + 2]! >> 5); const b = bins.get(k) ?? [0, 0, 0, 0]; b[0] += data[i]!; b[1] += data[i + 1]!; b[2] += data[i + 2]!; b[3]++; bins.set(k, b); n++; }
  if (!n) return { main: '#777777', vivid: '#777777', neutral: true, dark: false, light: false, swatches: [] };
  const raw = [...bins.values()].map((b) => ({ color: toHex([b[0] / b[3], b[1] / b[3], b[2] / b[3]]), share: b[3] / n })).sort((a, b) => b.share - a.share);
  const out: { color: string; share: number; lch: [number, number, number] }[] = [];
  for (const r of raw) { const c = toLch(r.color); const near = out.find((o) => { const dh = Math.abs(((o.lch[2] - c[2] + 540) % 360) - 180), chroma = Math.min(o.lch[1], c[1]); return Math.abs(o.lch[0] - c[0]) < 0.16 && Math.abs(o.lch[1] - c[1]) < 0.07 && (chroma < 0.035 || dh < 24); }); if (near) { const t = r.share / (near.share + r.share); near.color = mix(near.color, r.color, t); near.share += r.share; near.lch = toLch(near.color); } else out.push({ ...r, lch: c }); }
  out.sort((a, b) => b.share - a.share); const sig = out.filter((o) => o.share > 0.025), viv = [...sig].sort((a, b) => b.lch[1] * Math.min(1, b.share * 6 + 0.35) - a.lch[1] * Math.min(1, a.share * 6 + 0.35))[0] ?? out[0]!;
  const L = out.reduce((s, o) => s + o.lch[0] * o.share, 0), neutral = viv.lch[1] < 0.045;
  return { main: out[0]!.color, vivid: viv.color, neutral, dark: L < 0.42, light: L > 0.8, swatches: out.slice(0, 6).map(({ color, share }) => ({ color, share })) };
}
/** Same colour, moved in lightness until it separates from what is behind it. */
export function apart(c: string, bg: string, min = 3): string { if (contrast(c, bg) >= min) return c; const [L, C, H] = toLch(c), up = lum(bg) < 0.25; for (let d = 0.03; d < 0.9; d += 0.03) { const x = lch(Math.max(0, Math.min(1, L + (up ? d : -d))), C, H); if (contrast(x, bg) >= min) return x; } return up ? '#ffffff' : '#111111'; }
