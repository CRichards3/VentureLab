/** Moon phase from a mean-lunation count (reference new moon 2000-01-06 18:14 UTC). Good to roughly half a day:
 *  enough for the shape on a print, not for an almanac. */
const SYNODIC = 29.530588853, REF = Date.UTC(2000, 0, 6, 18, 14) / 86400000;
export function moonAge(dateIso: string): number | null {
  const m = dateIso.match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!m) return null;
  const day = Date.UTC(+m[1], +m[2] - 1, +m[3], 21) / 86400000; if (!Number.isFinite(day)) return null;
  return (((day - REF) % SYNODIC) + SYNODIC) % SYNODIC;
}
export const moonLit = (age: number) => (1 - Math.cos((2 * Math.PI * age) / SYNODIC)) / 2;
export function moonName(age: number) {
  const names = ['new moon', 'waxing crescent', 'first quarter', 'waxing gibbous', 'full moon', 'waning gibbous', 'last quarter', 'waning crescent'];
  return names[Math.floor((age / SYNODIC) * 8 + 0.5) % 8];
}
export const moonPhaseFraction = (age: number) => age / SYNODIC;
