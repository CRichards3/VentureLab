import { checkProject, claimSheet } from './claims';
import { loadAssets, loadFonts } from './loader';
import { renderFrame } from './render';
import type { Assets, Ctx, Rec } from './render/stage';
import { totalDuration } from './timeline';
import { H, W, type Project } from './types';
import { buildStoryboard } from './storyboard';

/** Hook used by `npm run render`, the contact-sheet script and the smoke test. Same renderer as the preview. */
let P: Project | null = null, A: Assets = {}, cv: HTMLCanvasElement | null = null;
const canvas = (w = W) => { cv ??= document.createElement('canvas'); const h = Math.round((w * H) / W); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const x = cv.getContext('2d', { willReadFrequently: true }) as Ctx; x.setTransform(w / W, 0, 0, w / W, 0, 0); x.imageSmoothingQuality = 'high'; return x; };
export const api = {
  async load(p: Project) { P = p; A = await loadAssets(p); await loadFonts([p.brand.font]); const r = checkProject(p); return { duration: totalDuration(p.scenes), ready: r.ready, open: r.open }; },
  frame(t: number, o: { width?: number; type?: string; quality?: number; draft?: boolean } = {}) { const x = canvas(o.width); renderFrame(x, P!, A, t, null, { draft: o.draft }); return cv!.toDataURL(o.type ?? 'image/jpeg', o.quality ?? 0.97); },
  records(t: number): Rec[] { const rec: Rec[] = []; renderFrame(canvas(270), P!, A, t, rec); return rec; },
  pixels(t: number, w = 90) { const x = canvas(w); renderFrame(x, P!, A, t); return Array.from(x.getImageData(0, 0, w, Math.round((w * H) / W)).data.filter((_, i) => i % 4 !== 3)); },
  claimSheet: () => claimSheet(P!),
  scenes: () => P!.scenes,
  rebuild(target = 15) { P = { ...P!, scenes: buildStoryboard(P!, target) }; return totalDuration(P.scenes); },
};
declare global { interface Window { specreel: typeof api } }
