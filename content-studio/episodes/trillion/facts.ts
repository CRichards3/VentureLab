/** Sources: docs/facts/THOUSANDFOLD_FACTS.md section A and ../channels/PILOT_FACTS.md. Metres unless stated. */
const IN = .0254;
export const NOTE = { l: 6.14 * IN, w: 2.61 * IN, t: .0043 * IN };          // US note, all values
export const BUNDLE = { x: NOTE.t * 1000, y: NOTE.w, z: NOTE.l };           // 1,000 notes on edge: $100,000 in hundreds
/** $1 million: ten bundles, two across and five high. $1 billion is 10×10×10 of these. $1 trillion is 10×10×10 of those. Same shape, ten times bigger. */
export const M = { x: BUNDLE.x * 2, y: BUNDLE.y * 5, z: BUNDLE.z }, B = { x: M.x * 10, y: M.y * 10, z: M.z * 10 }, T = { x: B.x * 10, y: B.y * 10, z: B.z * 10 };
export const volume = (usd: number) => usd / 100 * NOTE.l * NOTE.w * NOTE.t;
export const PITCH = { x: 105, z: 68 }, onPitch = (usd: number) => volume(usd) / (PITCH.x * PITCH.z);
export const stack = (usd: number) => usd / 100 * NOTE.t;                   // one pile of hundreds
export const PENNY = { d: .01905, t: .00152 }, BURJ = 828, ISS = 400e3, EARTH = 6371e3, RIM = 3.048;
export const DAYS = (years: number) => years * 365.25, left = (years: number) => 1e12 - DAYS(years) * 1e6, YEARS = 1e12 / 1e6 / 365.25;
export const spentBricks = (years: number) => DAYS(years) / 1000;           // $1 billion bricks gone after so many years
export const START_BC = 712;                                                 // December 2026 minus 2,737.85 years; there is no year 0
export const ft = (m: number) => m / .3048;
