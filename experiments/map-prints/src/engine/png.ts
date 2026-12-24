import { Zlib } from 'fflate';
import type { Scene } from './scene';
import { drawScene } from './canvas';
import { planPng } from './units';

const table = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
export function crc32(...parts: Uint8Array[]) { let c = 0xffffffff; for (const p of parts) for (let i = 0; i < p.length; i++) c = table[(c ^ p[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
const u32 = (...v: number[]) => { const b = new Uint8Array(v.length * 4), d = new DataView(b.buffer); v.forEach((x, i) => d.setUint32(i * 4, x)); return b; };
export function chunk(type: string, data: Uint8Array): Uint8Array[] { const t = new TextEncoder().encode(type); return [u32(data.length), t, data, u32(crc32(t, data))]; }
export const physChunk = (dpi: number) => { const ppm = Math.round(dpi / 0.0254); return chunk('pHYs', new Uint8Array([...u32(ppm, ppm), 1])); };
export function pngHeader(w: number, h: number, dpi: number): Uint8Array[] {
  return [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), ...chunk('IHDR', new Uint8Array([...u32(w, h), 8, 2, 0, 0, 0])), ...physChunk(dpi)];
}
/** RGBA rows → RGB with the PNG "up" filter (flat colour compresses to almost nothing). prev is the RGB of the row above. */
export function filterRows(rgba: Uint8ClampedArray | Uint8Array, width: number, rows: number, prev: Uint8Array) {
  const line = width * 3, out = new Uint8Array(rows * (line + 1)); let s = 0, d = 0; const cur = new Uint8Array(line);
  for (let y = 0; y < rows; y++) {
    out[d++] = 2;
    for (let x = 0; x < line; x += 3, s += 4) { cur[x] = rgba[s]; cur[x + 1] = rgba[s + 1]; cur[x + 2] = rgba[s + 2]; }
    for (let x = 0; x < line; x++) { out[d++] = cur[x] - prev[x]; prev[x] = cur[x]; }
  }
  return out;
}
/** Streams the print into a PNG strip by strip. Peak memory is about two strips plus the compressed file. */
export async function toPngBlob(scene: Scene, dpi: number, bleed: number, onProgress?: (f: number) => void, signal?: AbortSignal): Promise<Blob> {
  const plan = planPng(scene.w + bleed * 2, scene.h + bleed * 2, dpi); if (!plan.ok) throw new Error(plan.reason);
  const { width, height, stripRows } = plan, scale = dpi / 25.4, parts: BlobPart[] = [...pngHeader(width, height, dpi)] as BlobPart[];
  const z = new Zlib({ level: 5 }); z.ondata = d => { if (d.length) parts.push(...(chunk('IDAT', d.slice()) as BlobPart[])); };
  const cv = document.createElement('canvas'); cv.width = width; cv.height = stripRows;
  const ctx = cv.getContext('2d', { willReadFrequently: true }); if (!ctx) throw new Error('This browser would not give us a canvas that large. Use the PDF.');
  const prev = new Uint8Array(width * 3);
  for (let y = 0; y < height; y += stripRows) {
    if (signal?.aborted) throw new DOMException('Export cancelled', 'AbortError');
    const rows = Math.min(stripRows, height - y);
    drawScene(ctx as any, scene, scale, bleed * scale, bleed * scale - y, width, rows);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    z.push(filterRows(ctx.getImageData(0, 0, width, rows).data, width, rows, prev), y + rows >= height);
    onProgress?.((y + rows) / height); await new Promise(r => setTimeout(r, 0));
  }
  cv.width = cv.height = 1; parts.push(...(chunk('IEND', new Uint8Array(0)) as BlobPart[]));
  return new Blob(parts, { type: 'image/png' });
}
