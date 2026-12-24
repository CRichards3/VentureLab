import { AudioBufferSource, BufferTarget, CanvasSource, Mp4OutputFormat, Output, canEncodeAudio, canEncodeVideo } from 'mediabunny';
import { Ad } from '../engine/ad';
import { RATE, soundtrack } from '../engine/music';
import { canvas } from '../engine/photo';
import { FPS, type Project } from '../engine/types';
export interface Progress { done: number; total: number; stage: string; left?: number }
export interface Result { blob: Blob; name: string; seconds: number; w: number; h: number; sound: 'aac' | 'opus' | 'none'; notes: string[] }
export const slug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'ad';
export const fileName = (p: Project, ext: string) => `${slug([p.brief.brand, p.brief.name].filter(Boolean).join(' '))}-${p.look.direction}-${p.look.format.replace(':', 'x')}${p.look.seed > 1 ? `-v${p.look.seed}` : ''}.${ext}`;
export function track(ad: Ad) { return soundtrack(ad.project.look.direction, ad.dir.bpm, ad.dur, ad.spans.map((s) => ({ start: s.start, type: s.scene.type })), ad.project.look.seed); }
export function audioBuffer(ad: Ad): AudioBuffer { const t = track(ad), b = new AudioBuffer({ length: t.L.length, numberOfChannels: 2, sampleRate: RATE }); b.copyToChannel(t.L as Float32Array<ArrayBuffer>, 0); b.copyToChannel(t.R as Float32Array<ArrayBuffer>, 1); return b; }
/** What this browser can really write, checked before the button is offered. */
export async function support(): Promise<{ video: boolean; sound: Result['sound'] }> {
  if (typeof VideoEncoder === 'undefined') return { video: false, sound: 'none' }; const video = await canEncodeVideo('avc', { width: 1080, height: 1920, bitrate: 12e6 }).catch(() => false);
  if (typeof AudioEncoder === 'undefined') return { video, sound: 'none' }; if (await canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: RATE, bitrate: 192e3 }).catch(() => false)) return { video, sound: 'aac' }; return { video, sound: (await canEncodeAudio('opus', { numberOfChannels: 2, sampleRate: RATE, bitrate: 160e3 }).catch(() => false)) ? 'opus' : 'none' };
}
/** Renders every frame in this browser and packs a real MP4. Throws if anything fails: there is no pretend success. */
export async function exportMp4(p: Project, o: { scale?: number; signal: AbortSignal; on: (x: Progress) => void }): Promise<Result> {
  const s = await support(); if (!s.video) throw new Error('This browser cannot write H.264 video. Use a current version of Chrome, Edge or Safari, or "npm run render" from the command line.');
  const ad = await Ad.load(p), k = o.scale ?? 1, w = Math.round((ad.f.W * k) / 2) * 2, h = Math.round((ad.f.H * k) / 2) * 2, c = canvas(w, h), x = c.getContext('2d', { alpha: false })!, notes: string[] = [];
  const target = new BufferTarget(), out = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target }), video = new CanvasSource(c, { codec: 'avc', bitrate: Math.round(14e6 * k * k * ((ad.f.W * ad.f.H) / (1080 * 1920)) ** 0.7), keyFrameInterval: 2, latencyMode: 'quality' }); out.addVideoTrack(video, { frameRate: FPS });
  const sound = p.look.music ? s.sound : 'none', audio = sound === 'none' ? null : new AudioBufferSource({ codec: sound, bitrate: sound === 'aac' ? 192e3 : 160e3 }); if (audio) out.addAudioTrack(audio);
  if (p.look.music && sound === 'none') notes.push('This browser cannot write sound, so the file is silent.'); if (sound === 'opus') notes.push('Sound was written as Opus because this browser has no AAC encoder. It plays in Chrome and VLC but not in QuickTime, and some ad platforms refuse it. Export from Chrome or Safari on a Mac, or use "npm run render", for AAC.');
  try {
    await out.start(); if (audio) { o.on({ done: 0, total: ad.frames, stage: 'Writing the soundtrack' }); await new Promise((r) => setTimeout(r)); await audio.add(audioBuffer(ad)); audio.close(); }
    const t0 = performance.now(); for (let i = 0; i < ad.frames; i++) { if (o.signal.aborted) throw new DOMException('Cancelled', 'AbortError'); ad.final(x, i, { samples: 5 }); await video.add(i / FPS, 1 / FPS); const el = performance.now() - t0; o.on({ done: i + 1, total: ad.frames, stage: 'Drawing', left: i > 8 ? ((el / (i + 1)) * (ad.frames - i - 1)) / 1000 : undefined }); await new Promise((r) => setTimeout(r)); }
    o.on({ done: ad.frames, total: ad.frames, stage: 'Packing the file' }); await out.finalize(); if (!target.buffer?.byteLength) throw new Error('The browser produced an empty file.');
    return { blob: new Blob([target.buffer], { type: 'video/mp4' }), name: fileName(p, 'mp4'), seconds: ad.dur, w, h, sound, notes };
  } catch (e) { await out.cancel().catch(() => {}); throw e; } finally { ad.dispose(); }
}
