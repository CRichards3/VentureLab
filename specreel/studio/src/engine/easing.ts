export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function bezier(x1: number, y1: number, x2: number, y2: number) {
  const f = (t: number, a: number, b: number) => 3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 26; i++) { const v = f(t, x1, x2); if (Math.abs(v - x) < 1e-6) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
    return f(t, y1, y2);
  };
}

export const ease = {
  linear: (t: number) => clamp(t),
  outExpo: (t: number) => (t >= 1 ? 1 : t <= 0 ? 0 : 1 - Math.pow(2, -10 * t)),
  outCubic: (t: number) => 1 - Math.pow(1 - clamp(t), 3),
  outQuint: (t: number) => 1 - Math.pow(1 - clamp(t), 5),
  inCubic: (t: number) => Math.pow(clamp(t), 3),
  inOut: bezier(0.65, 0, 0.35, 1),
  inOutSine: (t: number) => 0.5 - Math.cos(Math.PI * clamp(t)) / 2,
  /** quick start, long precise settle */
  swift: bezier(0.16, 1, 0.3, 1),
  /** anticipates nothing, decisive in the middle: for panels and wipes */
  panel: bezier(0.76, 0, 0.18, 1),
};

/** Closed-form underdamped spring, 0 -> 1. Pure in t (seconds). */
export function spring(t: number, freq = 2.4, damping = 0.55) {
  if (t <= 0) return 0;
  const w0 = 2 * Math.PI * freq, z = clamp(damping, 0.05, 0.999), wd = w0 * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + ((z * w0) / wd) * Math.sin(wd * t));
}

/** Eased progress of t through the window [start, start + dur]. */
export function seg(t: number, start: number, dur: number, e: (x: number) => number = ease.swift) {
  if (dur <= 0) return t >= start ? 1 : 0;
  return e(clamp((t - start) / dur));
}
