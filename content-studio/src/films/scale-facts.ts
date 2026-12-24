/** Inputs and arithmetic for the trillion pilot. Sources: ../channels/PILOT_FACTS.md (F1–F11). */
const IN = 0.0254;
export const NOTE = { w: 6.14 * IN, d: 2.61 * IN, h: 0.0043 * IN };          // F1, F2 (metres)
export const noteVol = NOTE.w * NOTE.d * NOTE.h;                               // m³
export const volume = (usd: number) => (usd / 100) * noteVol;                  // $100 notes, packed with no gaps
export const cubeSide = (usd: number) => Math.cbrt(volume(usd));
export const PITCH = { l: 105, w: 68 };                                        // F8
export const pitchDepth = (usd: number) => volume(usd) / (PITCH.l * PITCH.w);
export const kg = (usd: number) => usd / 100 / 1000;                           // F4: about 1 g each
export const spentCubes = (years: number, perDay = 1e6) => (years * 365.25 * perDay) / 1e9;
export const yearsToSpend = (usd: number, perDay = 1e6) => usd / perDay / 365.25;
export const WOMAN = 63.5 * IN;                                                // F10
export const feetInches = (m: number) => { const i = Math.round(m / IN); return `${Math.floor(i / 12)} ft ${i % 12} in`; };
