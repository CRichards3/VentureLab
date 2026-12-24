/** All lengths inside the engine are decimal feet. Money is integer cents. */
export const EPS = 1e-6;
export const ceilE = (n: number) => Math.ceil(n - EPS);
export const round = (n: number, dp = 0) => { const f = 10 ** dp; return Math.round((n + Number.EPSILON) * f) / f; };

/** "12'6", 12' 6 1/2", 12.5, 12 6, 6in, 12ft 6in -> decimal feet. Returns null when it is not a length. */
export function parseFeet(raw: string): number | null {
  const s = raw.trim().toLowerCase().replace(/[′’`]/g, "'").replace(/[″”“]|''/g, '"').replace(/feet|foot|ft\.?/g, "'").replace(/inches|inch|in\.?/g, '"').replace(/\s+/g, ' ');
  if (!s) return null;
  const inch = String.raw`(\d+(?:\.\d+)?)?(?:[ -]?(\d+)\/(\d+))?`;
  const inches = (a?: string, n?: string, d?: string) => (a ? parseFloat(a) : 0) + (n && d && +d !== 0 ? +n / +d : 0);
  let m = s.match(/^(\d+(?:\.\d+)?|\.\d+)\s*'?$/);
  if (m) return parseFloat(m[1]!);
  m = s.match(new RegExp(String.raw`^${inch}\s*"$`));
  if (m && (m[1] || m[2])) return inches(m[1], m[2], m[3]) / 12;
  m = s.match(new RegExp(String.raw`^(\d+(?:\.\d+)?)\s*(?:'|\s)\s*-?\s*${inch}\s*"?$`));
  if (m && (m[2] || m[3])) return parseFloat(m[1]!) + inches(m[2], m[3], m[4]) / 12;
  return null;
}

/** 12.5 -> 12' 6"  (rounded to the nearest half inch, or `den`ths) */
export function fmtFt(ft: number, den = 2): string {
  const neg = ft < 0 ? '-' : '';
  const units = Math.round(Math.abs(ft) * 12 * den);
  const f = Math.floor(units / (12 * den));
  let rem = units - f * 12 * den;
  const whole = Math.floor(rem / den); rem -= whole * den;
  let n = rem, d = den;
  while (n && n % 2 === 0) { n /= 2; d /= 2; }
  const inch = n ? `${whole ? whole + ' ' : ''}${n}/${d}` : `${whole}`;
  if (inch === '0') return `${neg}${f}'`;
  return f ? `${neg}${f}' ${inch}"` : `${neg}${inch}"`;
}
export const fmtFtLong = (ft: number) => `${round(ft, 1).toLocaleString('en-US')} ft`;
export const money = (cents: number, whole = false) =>
  (cents < 0 ? '-' : '') + '$' + (Math.abs(cents) / 100).toLocaleString('en-US', { minimumFractionDigits: whole && cents % 100 === 0 ? 0 : 2, maximumFractionDigits: 2 });
export const num = (n: number, dp = 2) => round(n, dp).toLocaleString('en-US');
export const plural = (n: number, one: string, many = one + 's') => `${num(n)} ${n === 1 ? one : many}`;
let c = 0;
export const uid = (p = 'x') => `${p}${Date.now().toString(36)}${(c++).toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
