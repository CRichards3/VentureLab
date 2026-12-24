/** Timing helpers shared by every episode. */
export * from '../engine/time.ts';
import { clamp01, lerp, prog } from '../engine/time.ts';
export const smooth = (x: number) => { x = clamp01(x); return x * x * x * (x * (6 * x - 15) + 10); };
/** Eased 0→1 between two times. */
export const go = (t: number, a: number, b: number) => smooth(prog(t, a, b));
/** Fast start, long soft landing: good for things that arrive. */
export const land = (t: number, a: number, b: number) => { const k = prog(t, a, b); return k >= 1 ? 1 : 1 - Math.pow(2, -10 * k); };
/** Spring that overshoots once and settles. */
export const spring = (t: number, a: number, dur = .5) => { const k = prog(t, a, a + dur); return k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.exp(-6 * k) * Math.cos(k * 9.5) * (1 - k * k); };
export const inOut = (t: number, a: number, b: number, i = .25, o = .25) => Math.min(prog(t, a, a + i), 1 - prog(t, b - o, b));

/** One camera position. `d` is the distance from the target; az and el are in radians. */
export interface Shot { x: number; y: number; z: number; d: number; az: number; el: number; fov?: number; roll?: number }
export interface Move { t: number; shot: Shot; /** seconds of travel into this shot; 0 is a cut */ in?: number; drift?: Partial<Shot>; /** aim at the destination first, so a long zoom never swings through things on the way */ zoom?: boolean }
const mixLog = (a: number, b: number, k: number) => a * Math.pow(b / a, k);
const mixShot = (a: Shot, b: Shot, k: number, zoom = false): Shot => { const d = mixLog(a.d, b.d, k), p = zoom && Math.abs(a.d - b.d) > 1e-6 ? (d - a.d) / (b.d - a.d) : k; return { x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), z: lerp(a.z, b.z, p), d, az: lerp(a.az, b.az, k), el: lerp(a.el, b.el, k), fov: lerp(a.fov ?? 26, b.fov ?? 26, k), roll: lerp(a.roll ?? 0, b.roll ?? 0, k) }; };
const drifted = (m: Move, t: number): Shot => { const s = { ...m.shot }, q = Math.max(0, t - m.t); for (const [k, v] of Object.entries(m.drift ?? {})) (s as any)[k] = ((s as any)[k] ?? 0) + (v as number) * q; return s; };
/** Follow a list of moves. Each shot keeps drifting while it holds, and the next one blends in from wherever it got to. */
export function follow(moves: Move[], t: number): Shot { let s = drifted(moves[0], t); for (let i = 1; i < moves.length; i++) { const m = moves[i]; if (t < m.t) break; const k = m.in ? smooth(prog(t, m.t, m.t + m.in)) : 1; s = k >= 1 ? drifted(m, t) : mixShot(s, drifted(m, t), k, m.zoom); } return s; }
export const eye = (s: Shot): [number, number, number] => [s.x + Math.sin(s.az) * Math.cos(s.el) * s.d, s.y + Math.sin(s.el) * s.d, s.z + Math.cos(s.az) * Math.cos(s.el) * s.d];
/** A little hand-held life, repeatable. */
export const sway = (t: number, amt = 1) => [amt * (Math.sin(t * .9) + .5 * Math.sin(t * 2.1 + 1)), amt * (Math.cos(t * .7 + 2) + .5 * Math.sin(t * 1.7))] as const;
