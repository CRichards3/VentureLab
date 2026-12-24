import { seeThrough } from './holes';
import { boxBlur } from './matte';
import { extract, type Palette } from './palette';
import type { Photo, Pt, Rect } from './types';

export interface Shot {
  photo: Photo; id: string;
  /** cutouts are trimmed to the product; photos are whole */
  img: HTMLCanvasElement; w: number; h: number; aspect: number;
  /** trimmed area in 0..1 of the source file, to place pins */
  trim: Rect; cut: boolean;
  /** silhouette, inflated like a cushion: gives flat photos a little real depth */
  depth: HTMLCanvasElement | null; shadow: HTMLCanvasElement | null; contact: HTMLCanvasElement | null; foot: { x0: number; x1: number };
  palette: Palette;
}
export const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
export const c2d = (c: HTMLCanvasElement, read = false) => c.getContext('2d', read ? { willReadFrequently: true } : undefined)!;
export function loadImage(src: string): Promise<HTMLImageElement> { return new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i)); i.onerror = () => no(new Error('That file could not be read as a picture.')); i.src = src; }); }
const fromAlpha = (a: Float32Array, w: number, h: number, rgb = 0) => { const c = canvas(w, h), x = c2d(c), d = x.createImageData(w, h); for (let i = 0; i < a.length; i++) { d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = rgb; d.data[i * 4 + 3] = Math.min(1, a[i]) * 255; } x.putImageData(d, 0, 0); return c; };
/** Padding of the shadow textures, as a share of the product's size on each side. */
export const PAD = 0.3;
export async function loadShot(p: Photo, max = 1700): Promise<Shot> {
  const im = await loadImage(p.src), W = im.naturalWidth, H = im.naturalHeight; let t: Rect = { x: 0, y: 0, w: 1, h: 1 }, cut = p.cutout;
  if (cut) { const k = Math.min(1, 512 / Math.max(W, H)), c = canvas(W * k, H * k), x = c2d(c, true); x.drawImage(im, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, x1 = -1, y0 = c.height, y1 = -1, clear = 0; for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) { const a = d[(j * c.width + i) * 4 + 3]; if (a < 20) clear++; if (a > 40) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); } } if (x1 < 0 || clear / (c.width * c.height) < 0.01) cut = false; else t = { x: x0 / c.width, y: y0 / c.height, w: (x1 - x0 + 1) / c.width, h: (y1 - y0 + 1) / c.height }; }
  const sw = t.w * W, sh = t.h * H, k = Math.min(1, max / Math.max(sw, sh)), img = canvas(sw * k, sh * k); { const x = c2d(img); x.imageSmoothingQuality = 'high'; x.drawImage(im, t.x * W, t.y * H, sw, sh, 0, 0, img.width, img.height); }
  const s = 220 / Math.max(sw, sh), g = canvas(sw * s, sh * s), gx = c2d(g, true); gx.drawImage(img, 0, 0, g.width, g.height); const data = gx.getImageData(0, 0, g.width, g.height).data;
  const shot: Shot = { photo: p, id: p.id, img, w: img.width, h: img.height, aspect: img.width / img.height, trim: t, cut, depth: null, shadow: null, contact: null, foot: { x0: 0, x1: 1 }, palette: extract(data) };
  if (cut) Object.assign(shot, shade(data, g.width, g.height)); return shot;
}
/** Depth, cast shadow and contact shadow, all worked out from the silhouette. */
function shade(d: Uint8ClampedArray, w: number, h: number) {
  const a = new Float32Array(w * h); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] / 255;
  // open frames (wire stands, headbands) stay flat, because swelling would bend their straight parts: count see-through area shut in by the product
  const stiff = 1 - Math.min(1, Math.max(0, (seeThrough(a, w, h) - 0.1) / 0.15));
  // depth: blurs of several sizes multiplied by the silhouette swell towards the middle
  const R = Math.min(w, h), b1 = boxBlur(a.slice(), w, h, Math.max(1, Math.round(R * 0.05)), 2), b2 = boxBlur(a.slice(), w, h, Math.max(1, Math.round(R * 0.14)), 2), dep = new Float32Array(a.length); for (let i = 0; i < a.length; i++) dep[i] = a[i] * Math.min(1, Math.max(0, (b1[i] * 0.45 + b2[i] * 0.55 - 0.42) / 0.56)) * stiff; const ds = boxBlur(dep, w, h, 2, 2);
  const dc = canvas(w, h), dx = c2d(dc), id = dx.createImageData(w, h); for (let i = 0; i < ds.length; i++) { id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = ds[i] * 255; id.data[i * 4 + 3] = 255; } dx.putImageData(id, 0, 0);
  // cast shadow: sharp where the product meets the floor, softer further away
  const px = Math.round(w * PAD), py = Math.round(h * PAD), W = w + 2 * px, H = h + 2 * py, big = new Float32Array(W * H); for (let j = 0; j < h; j++) big.set(a.subarray(j * w, j * w + w), (j + py) * W + px); const L = [2, 7, 16].map((r) => boxBlur(big.slice(), W, H, r, 2)), sh = new Float32Array(W * H);
  for (let j = 0; j < H; j++) { const u = Math.min(1, Math.max(0, (py + h - j) / h)), v = Math.min(1.999, u * 2.4), i0 = Math.floor(v), f = v - i0; for (let i = 0; i < W; i++) { const o = j * W + i; sh[o] = (L[i0][o] * (1 - f) + L[Math.min(2, i0 + 1)][o] * f) * (1 - 0.72 * u); } }
  // contact: a dark line that follows the underside, column by column
  const ct = new Float32Array(W * H); let x0 = w, x1 = -1; const lows = new Float32Array(w).fill(-1); for (let i = 0; i < w; i++) for (let j = h - 1; j >= h * 0.72; j--) if (a[j * w + i] > 0.5) { lows[i] = j; break; }
  const seatRow = h - 1; for (let i = 0; i < w; i++) { if (lows[i] < 0) continue; const rise = (seatRow - lows[i]) / h; if (rise < 0.05) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); } const s = Math.max(0, 1 - rise / 0.26), y = lows[i] + py; for (let j = -3; j <= 3; j++) { const o = (Math.round(y) + j) * W + i + px; if (o >= 0 && o < ct.length) ct[o] = s; } }
  const c1 = boxBlur(ct.slice(), W, H, 2, 2), c2 = boxBlur(ct, W, H, 8, 2); for (let i = 0; i < c1.length; i++) c1[i] = Math.min(1, c1[i] * 0.9 + c2[i] * 1.7);
  if (x1 < x0) { x0 = 0; x1 = w - 1; } return { depth: dc, shadow: fromAlpha(sh, W, H), contact: fromAlpha(c1, W, H), foot: { x0: x0 / w, x1: (x1 + 1) / w } };
}
/** Pin given on the source photo -> 0..1 inside the trimmed product. */
export const pinIn = (s: Shot, p: Pt): Pt => ({ x: (p.x - s.trim.x) / s.trim.w, y: (p.y - s.trim.y) / s.trim.h });
