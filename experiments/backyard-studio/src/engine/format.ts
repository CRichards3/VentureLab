/** Feet and inches, to the nearest inch: 14.5 -> 14'-6" */
export function ftIn(feet: number): string {
  const neg = feet < -1 / 24;
  const inches = Math.round(Math.abs(feet) * 12);
  return `${neg ? '-' : ''}${Math.floor(inches / 12)}'-${inches % 12}"`;
}
/** Short clearances read better in inches. */
export const inches = (feet: number) => `${Math.round(feet * 12)}"`;
export const clear = (feet: number) => (feet < 4 ? inches(feet) : ftIn(feet));

export function money(n: number): string {
  return (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');
}
/** Planning figures are rounded so they do not look more exact than they are. */
export function roundMoney(n: number): number {
  const a = Math.abs(n), step = a >= 1000 ? 50 : a >= 100 ? 10 : 1;
  return Math.round(n / step) * step;
}
export const moneyRound = (n: number) => money(roundMoney(n));
export const num = (n: number, d = 1) => n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: d });

/** Accepts 14, 14.5, 14'6", 14' 6, 14-6, 6" . Returns feet or null. */
export function parseFeet(s: string): number | null {
  const t = s.trim().replace(/[\u2032\u2019]/g, "'").replace(/[\u2033\u201d]/g, '"').replace(/\s*(ft|feet)\.?/gi, "'").replace(/\s*(in|inches)\.?$/gi, '"');
  if (!t) return null;
  let m = /^(\d+(?:\.\d+)?)$/.exec(t);
  if (m) return +m[1];
  m = /^(\d+(?:\.\d+)?)\s*"$/.exec(t);
  if (m) return +m[1] / 12;
  m = /^(\d+(?:\.\d+)?)\s*'\s*-?\s*(?:(\d+(?:\.\d+)?)\s*"?)?$/.exec(t);
  if (m) return +m[1] + (m[2] ? +m[2] / 12 : 0);
  m = /^(\d+)-(\d+(?:\.\d+)?)"?$/.exec(t);
  if (m) return +m[1] + +m[2] / 12;
  return null;
}
