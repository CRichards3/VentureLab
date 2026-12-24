import type { Family, MassUnit, Unit } from './types';

const NG: Record<MassUnit, number> = { 'mg/L': 1e6, 'µg/L': 1e3, 'ng/L': 1 };

export function familyOf(u: Unit): Family {
  if (u in NG) return 'mass';
  if (u === 'pCi/L') return 'activity';
  if (u === 'NTU') return 'turbidity';
  if (u === 'P/A') return 'presence';
  return 'other';
}

/** Remove binary floating point dust without rounding away real digits. */
export const clean = (n: number) => Number(n.toPrecision(12));

export function parseUnit(raw: string): { unit: Unit | null; as?: 'N' | 'NO3' } {
  let s = raw.trim().toLowerCase().replace(/μ|µ/g, 'u').replace(/\s+/g, ' ');
  if (!s) return { unit: null };
  let as: 'N' | 'NO3' | undefined;
  const m = s.match(/\(?\bas (no3|n|nitrate|nitrogen)\b\)?/);
  if (m) { as = m[1] === 'no3' || m[1] === 'nitrate' ? 'NO3' : 'N'; s = s.replace(m[0], '').trim(); }
  const k = s.replace(/[\s.()]/g, '').replace(/liter|litre/, 'l').replace(/per/, '/');
  const map: Record<string, Unit> = {
    'mg/l': 'mg/L', mgl: 'mg/L', ppm: 'mg/L',
    'ug/l': 'µg/L', ugl: 'µg/L', 'mcg/l': 'µg/L', ppb: 'µg/L',
    'ng/l': 'ng/L', ngl: 'ng/L', ppt: 'ng/L',
    'pci/l': 'pCi/L', pcil: 'pCi/L',
    ntu: 'NTU', ntus: 'NTU',
    'p/a': 'P/A', pa: 'P/A', 'present/absent': 'P/A', 'presence/absence': 'P/A', '/100ml': 'P/A', 'mpn/100ml': 'P/A', 'cfu/100ml': 'P/A',
  };
  return { unit: map[k] ?? 'other', as };
}

export function convert(value: number, from: Unit, to: Unit): number | null {
  if (from === to) return value;
  if (familyOf(from) === 'mass' && familyOf(to) === 'mass')
    return clean((value * NG[from as MassUnit]) / NG[to as MassUnit]);
  return null;
}

/** Nitrate reported as NO3 -> as N. 14.007 / 62.004. */
export const NO3_TO_N = 14.007 / 62.004;

export const unitWords: Record<string, string> = {
  'mg/L': 'parts per million (ppm)', 'µg/L': 'parts per billion (ppb)', 'ng/L': 'parts per trillion (ppt)',
  'pCi/L': 'picocuries per liter', NTU: 'turbidity units',
};
export const unitShort: Record<string, string> = { 'mg/L': 'ppm', 'µg/L': 'ppb', 'ng/L': 'ppt', 'pCi/L': 'pCi/L', NTU: 'NTU', 'P/A': '' };

export function sigfigsOf(raw: string): number {
  const m = raw.replace(/,/g, '').match(/(\d*\.?\d+|\d+\.)(e[+-]?\d+)?/i);
  if (!m) return 3;
  const d = m[1];
  const digits = d.replace('.', '').replace(/^0+/, '');
  if (d.includes('.')) return Math.max(1, digits.length);
  return Math.max(1, digits.replace(/0+$/, '').length || 1);
}

/** Decimal text at a number of significant figures, never exponent form and never dropping integer digits. */
export function fmt(n: number, sf = 3): string {
  if (n === 0) return '0';
  const mag = Math.floor(Math.log10(Math.abs(n)));
  if (mag + 1 >= sf) return Math.round(n).toLocaleString('en-US');
  const s = n.toFixed(Math.min(8, sf - 1 - mag));
  return s;
}
/** For calculated averages: three figures, no trailing zero noise. */
export function fmtAvg(n: number): string {
  const s = fmt(n, 3);
  return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
}
