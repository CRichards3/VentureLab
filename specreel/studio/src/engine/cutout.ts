import { plainBackdrop, refine, type MatteResult } from './matte';
import { c2d, canvas, loadImage } from './photo';
export interface CutResult { src: string; original: string; method: string; warnings: string[]; w: number; h: number }
/** Longest side kept. Enough for a full-width 1080p close-up, small enough to store in the browser. */
export const MAX = 2000;
async function toMask(im: HTMLCanvasElement): Promise<{ mask: Float32Array; model: string } | null> {
  let info = await fetch('/api/model').then((r) => (r.ok ? r.json() : null)).catch(() => null) as { model: string | null; size: number; label: string } | null; if (!info?.model) return null;
  for (let go = 0; go < 2; go++) { const s: number = info.size, c = canvas(s, s), x = c2d(c, true); x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, s, s); x.drawImage(im, 0, 0, s, s); const d = x.getImageData(0, 0, s, s).data, rgb = new Uint8Array(s * s * 3); for (let i = 0; i < s * s; i++) { rgb[i * 3] = d[i * 4]; rgb[i * 3 + 1] = d[i * 4 + 1]; rgb[i * 3 + 2] = d[i * 4 + 2]; }
    const r: Response = await fetch('/api/matte', { method: 'POST', body: rgb }); if (r.status === 409) { const j = await r.json(); info = { ...info, size: j.size }; continue; } if (!r.ok) throw new Error((await r.json().catch(() => ({ error: 'The cutout failed.' }))).error);
    const m = new Uint8Array(await r.arrayBuffer()), id = x.createImageData(s, s); for (let i = 0; i < m.length; i++) { id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = m[i]; id.data[i * 4 + 3] = 255; } x.putImageData(id, 0, 0); const o = canvas(im.width, im.height), ox = c2d(o, true); ox.imageSmoothingQuality = 'high'; ox.drawImage(c, 0, 0, im.width, im.height); const f = ox.getImageData(0, 0, im.width, im.height).data, out = new Float32Array(im.width * im.height); for (let i = 0; i < out.length; i++) out[i] = f[i * 4] / 255; return { mask: out, model: r.headers.get('X-Model') ?? '' }; }
  return null;
}
export async function shrink(src: string, max = MAX): Promise<HTMLCanvasElement> { const im = await loadImage(src), k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = canvas(im.naturalWidth * k, im.naturalHeight * k), x = c2d(c, true); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); return c; }
export const encode = (c: HTMLCanvasElement, q = 0.93) => c.toDataURL('image/webp', q);
/** Photo in, transparent product out. Uses the model when there is one, and the backdrop colour alone when there is not. */
export async function cutout(src: string): Promise<CutResult> {
  const c = await shrink(src), x = c2d(c, true), im = x.getImageData(0, 0, c.width, c.height), n = c.width * c.height, original = encode(c, 0.9); let clear = 0; for (let i = 3; i < im.data.length; i += 4) if (im.data[i] < 30) clear++; if (clear / n > 0.03) return { src: encode(c), original, method: 'already transparent', warnings: [], w: c.width, h: c.height };
  const got = await toMask(c); let r: MatteResult; if (got) r = refine({ data: im.data, w: c.width, h: c.height }, got.mask); else { if (!plainBackdrop({ data: im.data, w: c.width, h: c.height })) return { src: original, original, method: 'none', warnings: ['This background is not plain, and the cutout model is not installed. Run "npm run setup", or use it as a full photo.'], w: c.width, h: c.height }; r = refine({ data: im.data, w: c.width, h: c.height }, new Float32Array(n).fill(0.3)); }
  x.putImageData(new ImageData(r.data as Uint8ClampedArray<ArrayBuffer>, c.width, c.height), 0, 0); return { src: encode(c), original, method: (got?.model || 'colour') + '/' + r.method, warnings: r.warnings, w: c.width, h: c.height };
}
