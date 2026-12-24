import { BufferTarget, CanvasSource, Mp4OutputFormat, Output, QUALITY_HIGH, WebMOutputFormat, canEncodeVideo } from 'mediabunny';
import { loadAssets, loadFonts } from '../engine/loader';
import { frameCount } from '../engine/timeline';
import { FPS, H, W, type Project } from '../engine/types';
import { drawTo } from './player';

export interface Codec { codec: 'avc' | 'vp9' | 'vp8' | 'av1'; ext: 'mp4' | 'webm'; name: string; note: string }
const LIST: Codec[] = [
  { codec: 'avc', ext: 'mp4', name: 'MP4 (H.264)', note: 'Accepted everywhere, including TikTok and Meta.' }, { codec: 'vp9', ext: 'webm', name: 'WebM (VP9)', note: 'Plays in browsers. Ad platforms usually want MP4, so convert it or use the command line.' },
  { codec: 'vp8', ext: 'webm', name: 'WebM (VP8)', note: 'Plays in browsers. Convert to MP4 before uploading as an ad.' }, { codec: 'av1', ext: 'mp4', name: 'MP4 (AV1)', note: 'Small files, but check your ad platform takes AV1.' },
];
/** Asks this browser what it can really encode at full size instead of guessing from its name. */
export async function detect(): Promise<Codec[]> { if (typeof VideoEncoder === 'undefined') return []; const ok = await Promise.all(LIST.map((c) => canEncodeVideo(c.codec, { width: W, height: H }).catch(() => false))); return LIST.filter((_, i) => ok[i]); }

export async function exportVideo(p: Project, c: Codec, o: { draft: boolean; onProgress: (done: number, total: number) => void; signal: AbortSignal }): Promise<Blob> {
  const assets = await loadAssets(p); await loadFonts([p.brand.font]); const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const out = new Output({ format: c.ext === 'mp4' ? new Mp4OutputFormat() : new WebMOutputFormat(), target: new BufferTarget() }); const src = new CanvasSource(cv, { codec: c.codec, quality: QUALITY_HIGH }); out.addVideoTrack(src, { frameRate: FPS }); await out.start(); const n = frameCount(p.scenes);
  for (let i = 0; i < n; i++) { if (o.signal.aborted) { await out.cancel(); throw new DOMException('Export stopped', 'AbortError'); } drawTo(cv, p, assets, i / FPS, { draft: o.draft }); await src.add(i / FPS, 1 / FPS); o.onProgress(i + 1, n); if (i % 4 === 0) await new Promise((r) => setTimeout(r)); }
  await out.finalize(); return new Blob([(out.target as BufferTarget).buffer!], { type: c.ext === 'mp4' ? 'video/mp4' : 'video/webm' });
}
export function save(b: Blob, name: string) { const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 30000); }
export const slug = (p: Project) => `${p.product.brand} ${p.product.name}`.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'product-ad';
