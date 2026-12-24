import type { PhotoBlob, PhotoMeta } from '../core/types';
import { sha256 } from '../core/hash';
import { exifDateTime } from '../core/exif';
import { stampNow } from '../core/format';
import { uid } from '../core/templates';

export const MAX_EDGE = 1600;
export const JPEG_QUALITY = 0.82;

export function fitWithin(w: number, h: number, max = MAX_EDGE): [number, number] {
  const k = Math.min(1, max / Math.max(w, h));
  return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))];
}

/**
 * Turns a picked or captured file into the copy we keep: rotated upright, at most 1600 px, JPEG.
 * Re-encoding drops all embedded metadata, including GPS. Only the camera's date-time is read out first.
 */
export async function preparePhoto(file: File, matches?: string): Promise<{ meta: PhotoMeta; blob: PhotoBlob }> {
  const cameraTime = exifDateTime(new Uint8Array(await file.slice(0, 256 * 1024).arrayBuffer()));
  let bmp: ImageBitmap;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { throw new Error(`${file.name || 'This file'} could not be opened as a picture. Use a JPEG, PNG or WebP file.`); }
  const [w, h] = fitWithin(bmp.width, bmp.height), c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, w, h); bmp.close();
  const out = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', JPEG_QUALITY));
  if (!out) throw new Error('This device could not save the picture. It may be low on memory.');
  const data = new Uint8Array(await out.arrayBuffer()), id = uid();
  return {
    blob: { id, mime: 'image/jpeg', data },
    meta: { id, sha256: await sha256(data), mime: 'image/jpeg', width: w, height: h, bytes: data.length, added: stampNow(), ...(cameraTime ? { cameraTime } : {}), ...(matches ? { matches } : {}) },
  };
}
