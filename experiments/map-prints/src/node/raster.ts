/** Turns a scene into real files without a browser. Same display list, same drawing code as the page. */
import { createCanvas, type SKRSContext2D } from '@napi-rs/canvas';
import { createDeflate } from 'node:zlib';
import { createWriteStream } from 'node:fs';
import { open, rename } from 'node:fs/promises';
import { once } from 'node:events';
import type { Scene } from '../engine/scene';
import { drawScene } from '../engine/canvas';
import { chunk, filterRows, pngHeader } from '../engine/png';
import { mmToPx, planPng } from '../engine/units';

/** A picture of the trimmed sheet, `long` pixels on its longer side. */
export function toCanvas(scene: Scene, long: number) { const s = long / Math.max(scene.w, scene.h), w = Math.round(scene.w * s), h = Math.round(scene.h * s), c = createCanvas(w, h); drawScene(c.getContext('2d') as any, scene, s, 0, 0, w, h); return c; }
export const toJpeg = (scene: Scene, long: number, quality = 86) => toCanvas(scene, long).toBuffer('image/jpeg', quality);
/** A window of the print at its real resolution: x,y,w,h in mm. */
export function toCrop(scene: Scene, dpi: number, x: number, y: number, w: number, h: number) { const s = dpi / 25.4, W = Math.round(w * s), H = Math.round(h * s), c = createCanvas(W, H); drawScene(c.getContext('2d') as any, scene, s, -x * s, -y * s, W, H); return c; }

/** Writes the print as a PNG, a strip at a time, straight to disk. */
export async function writePng(scene: Scene, file: string, dpi: number, bleed = 0): Promise<{ width: number; height: number }> {
  const width = mmToPx(scene.w + bleed * 2, dpi), height = mmToPx(scene.h + bleed * 2, dpi), { stripRows } = planPng(scene.w + bleed * 2, scene.h + bleed * 2, dpi, 40), scale = dpi / 25.4, tmp = `${file}.part`, out = createWriteStream(tmp); const put = async (b: Uint8Array) => { if (!out.write(b)) await once(out, 'drain'); };
  for (const b of pngHeader(width, height, dpi)) await put(b); const z = createDeflate({ level: 6, chunkSize: 1 << 18 }), done = (async () => { for await (const d of z) for (const b of chunk('IDAT', d as Uint8Array)) await put(b); })();
  const prev = new Uint8Array(width * 3), cv = createCanvas(width, Math.min(stripRows, height)), ctx = cv.getContext('2d') as SKRSContext2D;
  for (let y = 0; y < height; y += stripRows) { const rows = Math.min(stripRows, height - y); drawScene(ctx as any, scene, scale, bleed * scale, bleed * scale - y, width, rows); ctx.setTransform(1, 0, 0, 1, 0, 0); if (!z.write(filterRows(ctx.getImageData(0, 0, width, rows).data, width, rows, prev))) await once(z, 'drain'); }
  z.end(); await done; for (const b of chunk('IEND', new Uint8Array(0))) await put(b); out.end(); await once(out, 'finish'); await rename(tmp, file); return { width, height };
}
/** Reads back what a PNG file says about itself. */
export async function readPngFacts(file: string) { const f = await open(file); try { const b = Buffer.alloc(128); await f.read(b, 0, 128, 0); if (b.toString('latin1', 1, 4) !== 'PNG') throw new Error('Not a PNG'); const i = b.indexOf('pHYs', 0, 'latin1'), ppm = i > 0 ? b.readUInt32BE(i + 4) : 0; return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), dpi: Math.round(ppm * 0.0254 * 100) / 100 }; } finally { await f.close(); } }
