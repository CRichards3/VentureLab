import './fonts.css';
import { Ad } from './engine/ad';
import { recompose, stillAt } from './engine/compose';
import { cutout, encode, shrink } from './engine/cutout';
import { soundtrack, wav } from './engine/music';
import { canvas } from './engine/photo';
import { FPS, type Project } from './engine/types';
/** Used by the command-line scripts: the same engine as the studio, driven from outside. */
let ad: Ad | null = null; const out = canvas(2, 2), cx = out.getContext('2d', { alpha: false })!;
const api = {
  async load(p: Project, o: { recompose?: boolean } = {}) { ad?.dispose(); if (o.recompose || !p.scenes?.length) p = recompose(p); ad = await Ad.load(p); (globalThis as any).ad = ad; return { dur: ad.dur, frames: ad.frames, W: ad.f.W, H: ad.f.H, fps: FPS, spans: ad.spans.map((s) => ({ type: s.scene.type, start: s.start, dur: s.dur, still: stillAt(s) })), scenes: p.scenes, theme: ad.th, palette: ad.palette }; },
  still(t: number, w: number, type = 'image/jpeg', q = 0.9) { const a = ad!; out.width = w; out.height = Math.round((w * a.f.H) / a.f.W); a.draw(cx, t); return out.toDataURL(type, q); },
  frame(i: number, w: number, samples: number) { const a = ad!; const h = Math.round((w * a.f.H) / a.f.W); if (out.width !== w || out.height !== h) { out.width = w; out.height = h; } a.final(cx, i, { samples }); return out.toDataURL('image/jpeg', 0.96); },
  sound() { const a = ad!, b = wav(soundtrack(a.project.look.direction, a.dir.bpm, a.dur, a.spans.map((s) => ({ start: s.start, type: s.scene.type })), a.project.look.seed)), u = new Uint8Array(b as any); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); },
  cutout, async shrinkTo(src: string, max: number, q: number) { return encode(await shrink(src, max), q); },
};
export type RenderApi = typeof api; (globalThis as unknown as { specreel: RenderApi }).specreel = api;
