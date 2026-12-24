/** Timeline helpers. Films are pure functions of time: no state survives between frames. */
export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** 0→1 progress of t through [a,b]. */
export const prog = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
export const easeIn = (x: number) => x * x * x;
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
/** Slight overshoot, settles at exactly 1. */
export const settle = (x: number) => (x >= 1 ? 1 : 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2));
/** Interpolate sizes multiplicatively, so a zoom feels constant-speed at every scale. */
export const expLerp = (a: number, b: number, k: number) => a * Math.pow(b / a, k);
/** fade in over `i`, out over `o`. */
export const window01 = (t: number, a: number, b: number, i = 0.35, o = 0.35) =>
  Math.min(prog(t, a, a + i), 1 - prog(t, b - o, b));
/** Deterministic pseudo-random in [0,1) from an integer. */
export const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export interface Key<T> { t: number; v: T; ease?: (x: number) => number; }
export function track(keys: Key<number>[], t: number, mix = lerp): number {
  if (t <= keys[0].t) return keys[0].v;
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i].t) {
      const k = (keys[i].ease ?? easeInOut)(prog(t, keys[i - 1].t, keys[i].t));
      return mix(keys[i - 1].v, keys[i].v, k);
    }
  }
  return keys[keys.length - 1].v;
}
