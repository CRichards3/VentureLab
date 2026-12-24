import type { DrumOpts, Ring } from './drum-sim';
const d = (deg: number) => deg * Math.PI / 180;
/** Four concentric walls, one gap each. The marbles start in the middle; the only way out is through all four. */
const rings: Ring[] = [{ R: 270, gaps: [[d(90), 48]] }, { R: 345, gaps: [[d(250), 46]] }, { R: 415, gaps: [[d(60), 44]] }, { R: 482, gaps: [[d(215), 42]] }];
export const N = 10000;
export const SIM_SECONDS = 24;
export const DRUM: DrumOpts = { n: N, r: 2.35, rings, spokes: [], wall: 9, cx: 540, cy: 860, floor: 1530, width: 1080, omega: .9, seconds: SIM_SECONDS, fps: 30, startR: [0, 270], seed: 7, speed: 2.6 };
