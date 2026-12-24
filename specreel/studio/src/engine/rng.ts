/** Everything random in an ad comes from here, so the same project always gives the same film. */
export function rng(seed: number) { let a = (seed * 2654435761) >>> 0 || 1; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** Smooth 1-D noise in -1..1, for drifting light and handheld cameras. */
export function drift(t: number, seed = 0) { const h = (n: number) => { const x = Math.sin((n + seed * 57.31) * 127.1) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; }; const i = Math.floor(t), f = t - i, s = f * f * (3 - 2 * f); return h(i) * (1 - s) + h(i + 1) * s; }
