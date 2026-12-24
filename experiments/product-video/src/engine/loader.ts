import type { Asset, Assets } from './render/stage';
import type { FontId, Photo, Project } from './types';
import { FONTS } from './fonts';
import { toHex } from './color';

const mk = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i)); i.onerror = () => no(new Error('That file could not be read as a picture.')); i.src = src; });
}
/** Measures where the product actually is inside the picture: opaque bounds, the span touching the floor, average colour. */
export function measureImage(img: HTMLImageElement) {
  const w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, 400 / Math.max(w, h)); const c = mk(w * k, h * k), x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(img, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, x1 = -1, y0 = c.height, y1 = -1, clear = 0, r = 0, g = 0, b = 0, n = 0;
  for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) { const o = (j * c.width + i) * 4, a = d[o + 3]!; if (a < 24) clear++; if (a > 60) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; if (a > 200) { r += d[o]!; g += d[o + 1]!; b += d[o + 2]!; n++; } } }
  if (x1 < 0) { x0 = 0; y0 = 0; x1 = c.width - 1; y1 = c.height - 1; }
  let f0 = c.width, f1 = -1; const band = Math.max(2, Math.round((y1 - y0) * 0.035)); for (let j = y1 - band; j <= y1; j++) for (let i = x0; i <= x1; i++) if (d[(j * c.width + i) * 4 + 3]! > 120) { if (i < f0) f0 = i; if (i > f1) f1 = i; } if (f1 < 0) { f0 = x0; f1 = x1; }
  return { w, h, cutout: clear / (c.width * c.height) > 0.04, trim: { x: x0 / k, y: y0 / k, w: (x1 - x0 + 1) / k, h: (y1 - y0 + 1) / k }, foot: { x0: f0 / k, x1: (f1 + 1) / k }, avg: n ? toHex([r / n, g / n, b / n]) : '#888888' };
}
export async function loadAsset(p: Photo): Promise<Asset> {
  const img = await loadImage(p.src), m = measureImage(img); const tints = new Map<string, HTMLCanvasElement>(); let refl: HTMLCanvasElement | null = null; const cut = p.cutout && m.cutout;
  return {
    id: p.id, img, w: m.w, h: m.h, cutout: cut, trim: m.trim, foot: m.foot, avg: m.avg, focal: p.focal, pins: p.pins ?? {},
    tint(color) { let c = tints.get(color); if (!c) { c = mk(m.w * 0.6, m.h * 0.6); const x = c.getContext('2d')!; x.drawImage(img, 0, 0, c.width, c.height); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); if (tints.size > 24) tints.clear(); tints.set(color, c); } return c; },
    // the photo flipped about its own floor line, fading out: laid out so it can be drawn at the same size as the photo
    reflection() { if (!cut) return null; if (!refl) { const k = 0.5; refl = mk(m.w * k, m.h * k); const x = refl.getContext('2d')!; const below = m.h - m.trim.y - m.trim.h; x.save(); x.translate(0, refl.height); x.scale(1, -1); x.drawImage(img, 0, 0, refl.width, refl.height); x.restore(); x.globalCompositeOperation = 'destination-in'; const top = below * k, g = x.createLinearGradient(0, top, 0, top + m.trim.h * k * 0.26); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, refl.width, refl.height); } return refl; },
  };
}
const cache = new Map<string, Promise<Asset>>();
export async function loadAssets(p: Project): Promise<Assets> {
  const out: Assets = {}; await Promise.all(p.photos.map(async (ph) => { const k = `${ph.src.length}:${ph.src.slice(-48)}:${ph.cutout}`; let a = cache.get(k); if (!a) { a = loadAsset(ph); cache.set(k, a); a.catch(() => cache.delete(k)); } out[ph.id] = { ...(await a), id: ph.id, focal: ph.focal, pins: ph.pins ?? {} }; })); return out;
}
export async function loadFonts(ids: FontId[]) {
  const jobs: Promise<unknown>[] = [document.fonts.load('700 48px "Sofia Sans"')]; for (const id of new Set(ids)) { const f = FONTS[id]; for (const [w, fam] of [[f.dw, f.display], [f.light, f.display], [f.bw, f.body]] as const) jobs.push(document.fonts.load(`${w} 80px "${fam}"`)); } await Promise.all(jobs);
}
/**
 * Removes a plain studio background by flooding in from the edges. It only ever makes pixels transparent;
 * it never paints new ones. Returns null when the border is not one plain colour.
 */
export async function clearBackground(src: string, tolerance = 26): Promise<{ src: string; removed: number } | null> {
  const img = await loadImage(src); const k = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight)); const c = mk(img.naturalWidth * k, img.naturalHeight * k), x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(img, 0, 0, c.width, c.height); const id = x.getImageData(0, 0, c.width, c.height); const res = floodAlpha(id.data, c.width, c.height, tolerance); if (!res) return null; x.putImageData(id, 0, 0); return { src: c.toDataURL('image/webp', 0.92), removed: res };
}
/** Pure pixel routine behind clearBackground. Mutates alpha in place; returns the share removed, or null if the border is busy. */
export function floodAlpha(d: Uint8ClampedArray, w: number, h: number, tol: number): number | null {
  const edge: number[] = []; for (let i = 0; i < w; i++) edge.push(i, (h - 1) * w + i); for (let j = 0; j < h; j++) edge.push(j * w, j * w + w - 1); const med = [0, 1, 2].map((c) => { const v = edge.map((p) => d[p * 4 + c]!).sort((a, b) => a - b); return v[v.length >> 1]!; }); const dist = (p: number) => Math.max(Math.abs(d[p * 4]! - med[0]!), Math.abs(d[p * 4 + 1]! - med[1]!), Math.abs(d[p * 4 + 2]! - med[2]!)); const near = edge.filter((p) => dist(p) <= tol).length / edge.length; if (near < 0.8) return null;
  const seen = new Uint8Array(w * h), q: number[] = []; for (const p of edge) if (!seen[p] && dist(p) <= tol) { seen[p] = 1; q.push(p); } while (q.length) { const p = q.pop()!; const px = p % w; for (const n of [px > 0 ? p - 1 : -1, px < w - 1 ? p + 1 : -1, p - w, p + w]) if (n >= 0 && n < w * h && !seen[n] && dist(n) <= tol) { seen[n] = 1; q.push(n); } }
  let gone = 0; for (let p = 0; p < w * h; p++) { if (seen[p]) { d[p * 4 + 3] = 0; gone++; } else { const px = p % w; const by = (px > 0 && seen[p - 1]) || (px < w - 1 && seen[p + 1]) || (p >= w && seen[p - w]) || (p < w * (h - 1) && seen[p + w]); if (by) d[p * 4 + 3] = Math.min(255, Math.max(90, dist(p) * 4)); } } return gone / (w * h);
}
