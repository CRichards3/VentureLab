import { ease } from './easing';
import { FPS, type Project, type Scene } from './types';

export const MIN_SCENE = 1.2;
export const MAX_SCENE = 5;
/** A scene's transition plays over the first moments of the scene while the previous one keeps moving underneath. */
export const TRANSITION_LEN: Record<string, number> = { cut: 0, shove: 0.55, slats: 0.7, wipe: 0.6, dissolve: 0.6, blades: 0.6 };

export interface Placed { scene: Scene; index: number; start: number; end: number }

export function place(scenes: Scene[]): Placed[] {
  let t = 0;
  return scenes.map((scene, index) => { const start = t; t += scene.duration; return { scene, index, start, end: t }; });
}
export const totalDuration = (scenes: Scene[]) => Math.round(scenes.reduce((s, x) => s + x.duration, 0) * 1000) / 1000;
export const frameCount = (scenes: Scene[], fps = FPS) => Math.round(totalDuration(scenes) * fps);

export interface Moment { cur: Placed; local: number; prev?: Placed; prevLocal: number; mix: number }

/** What is on screen at t. `mix` is transition progress 0..1; 1 means only `cur` is visible. */
export function at(scenes: Scene[], t: number): Moment | null {
  const p = place(scenes);
  if (!p.length) return null;
  const last = p[p.length - 1]!;
  const tt = Math.max(0, Math.min(t, last.end - 1e-6));
  const cur = p.find((x) => tt < x.end) ?? last;
  const local = tt - cur.start;
  const prev = cur.index > 0 ? p[cur.index - 1] : undefined;
  const len = Math.min(TRANSITION_LEN[cur.scene.transition] ?? 0, cur.scene.duration * 0.45);
  const mix = prev && len > 0 ? Math.min(1, local / len) : 1;
  return { cur, local, prev: mix < 1 ? prev : undefined, prevLocal: prev ? prev.scene.duration + local : 0, mix: ease.linear(mix) };
}

export function reorder<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const out = list.slice(); const [x] = out.splice(from, 1); out.splice(to, 0, x!); return out;
}

/** "750 ml" and "4 °C" are read as one word each. */
export function words(scene: Scene) {
  return scene.lines.reduce((n, l) => n + `${l.text} ${l.sub ?? ''}`.replace(/(\d) (?=(°|[a-z]{1,2}\b))/gi, '$1').trim().split(/\s+/).filter(Boolean).length, 0);
}
/** Comfortable reading time: about four words a second plus time for the entrance. */
export const readingTime = (scene: Scene) => Math.round((0.6 + words(scene) / 4) * 10) / 10;
export const tooFast = (scene: Scene) => scene.duration + 0.05 < readingTime(scene) * 0.8;

/** Scale durations so the whole cut lands on `target`, respecting per-scene limits, on whole frames. */
export function fitDurations(scenes: Scene[], target: number): Scene[] {
  let ds = scenes.map((s) => s.duration);
  for (let k = 0; k < 12; k++) {
    const sum = ds.reduce((a, b) => a + b, 0);
    if (Math.abs(sum - target) < 0.02) break;
    ds = ds.map((d) => Math.max(MIN_SCENE, Math.min(MAX_SCENE, (d * target) / sum)));
  }
  return scenes.map((s, i) => ({ ...s, duration: Math.round(ds[i]! * 10) / 10 }));
}

export const isEmpty = (p: Project) => p.scenes.length === 0;
