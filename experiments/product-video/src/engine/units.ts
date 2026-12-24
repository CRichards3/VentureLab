/** Reads quantities out of free text so "0.75 L" and "750 ml" compare equal and "24 oz" never matches "24 hours". */
export type Dim = 'length' | 'mass' | 'volume' | 'time' | 'tempC' | 'percent' | 'money' | 'power' | 'light' | 'kelvin' | 'count' | 'denier' | 'charge' | 'energy' | 'angle' | 'voltage' | 'current' | 'pressure' | 'sound' | 'freq';
export interface Qty { raw: string; value: number; dim: Dim; unit: string; index: number; bound?: 'over' | 'upto' }

const U: Record<string, [Dim, number]> = {
  mm: ['length', 1], millimetre: ['length', 1], millimeter: ['length', 1], cm: ['length', 10], centimetre: ['length', 10], centimeter: ['length', 10], m: ['length', 1000], metre: ['length', 1000], meter: ['length', 1000], in: ['length', 25.4], inch: ['length', 25.4], inches: ['length', 25.4], '"': ['length', 25.4], '″': ['length', 25.4], ft: ['length', 304.8], foot: ['length', 304.8], feet: ['length', 304.8], km: ['length', 1e6], mile: ['length', 1609344],
  g: ['mass', 1], gram: ['mass', 1], gramme: ['mass', 1], kg: ['mass', 1000], kilo: ['mass', 1000], kilogram: ['mass', 1000], oz: ['mass', 28.3495], ounce: ['mass', 28.3495], lb: ['mass', 453.592], pound: ['mass', 453.592],
  ml: ['volume', 1], millilitre: ['volume', 1], milliliter: ['volume', 1], cl: ['volume', 10], l: ['volume', 1000], litre: ['volume', 1000], liter: ['volume', 1000], 'fl oz': ['volume', 29.5735], gallon: ['volume', 3785.41], pint: ['volume', 473.176],
  s: ['time', 1], sec: ['time', 1], second: ['time', 1], min: ['time', 60], minute: ['time', 60], h: ['time', 3600], hr: ['time', 3600], hour: ['time', 3600], day: ['time', 86400], week: ['time', 604800], month: ['time', 2629800], year: ['time', 31557600], yr: ['time', 31557600],
  '°c': ['tempC', 1], '°f': ['tempC', 1], '%': ['percent', 1], percent: ['percent', 1], w: ['power', 1], watt: ['power', 1], lm: ['light', 1], lumen: ['light', 1], k: ['kelvin', 1], kelvin: ['kelvin', 1],
  d: ['denier', 1], denier: ['denier', 1], mah: ['charge', 1], ah: ['charge', 1000], wh: ['energy', 1], kwh: ['energy', 1000], '°': ['angle', 1], degree: ['angle', 1], v: ['voltage', 1], volt: ['voltage', 1], a: ['current', 1], amp: ['current', 1], bar: ['pressure', 1], psi: ['pressure', 0.0689476], db: ['sound', 1], hz: ['freq', 1], khz: ['freq', 1000],
};
const CUR: Record<string, string> = { $: 'USD', '£': 'GBP', '€': 'EUR' };
const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, twenty: 20, thirty: 30, hundred: 100, double: 2, triple: 3, half: 0.5 };

const unitList = Object.keys(U).sort((a, b) => b.length - a.length).map((u) => u.replace(/[.*+?^${}()|[\]\\"]/g, '\\$&'));
const NUM = String.raw`\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?`;
const RE = new RegExp(String.raw`([$£€])?\s?(?<![\w.])(${NUM})(?:\s?-?\s?(${unitList.join('|')})(s|es)?(?![a-zé]))?`, 'gi');

function lookup(raw: string | undefined): [string, Dim, number] | null {
  if (!raw) return null;
  const k = raw.toLowerCase(); const u = U[k]; if (!u) return null;
  return [k, u[0], u[1]];
}
const convert = (n: number, unit: string, f: number) => (unit === '°f' ? ((n - 32) * 5) / 9 : n * f);

export function quantities(text: string): Qty[] {
  type R = { raw: string; n: number; unit: string | null; dim: Dim; f: number; index: number; end: number; bound?: 'over' | 'upto' };
  const out: R[] = [];
  for (const m of text.matchAll(RE)) {
    const n = parseFloat(m[2]!.replace(/,/g, '')); const cur = m[1]; const u = lookup(m[3]);
    const index = m.index!; const before = text.slice(0, index).toLowerCase();
    const bound = /(over|more than|at least|above|beyond|>\s?)\s*$/.test(before) ? 'over' : /(up to|under|less than|below|<\s?)\s*$/.test(before) ? 'upto' : undefined;
    out.push({ raw: m[0].trim(), n, unit: cur ? CUR[cur]! : u?.[0] ?? null, dim: cur ? 'money' : u?.[1] ?? 'count', f: cur ? 1 : u?.[2] ?? 1, index, end: index + m[0].length, bound: bound as R['bound'] });
  }
  // "268 x 78 mm", "2700–5000 K": a bare number borrows the unit of the next one when joined by a range or multiply sign
  for (let i = out.length - 2; i >= 0; i--) {
    const a = out[i]!, b = out[i + 1]!;
    if (a.unit === null && b.unit !== null && b.dim !== 'money' && /^\s*(x|×|–|-|to|by|\/)\s*$/i.test(text.slice(a.end, b.index))) { a.unit = b.unit; a.dim = b.dim; a.f = b.f; }
  }
  const res: Qty[] = out.map((r) => ({ raw: r.raw, value: convert(r.n, r.unit ?? '', r.f), dim: r.dim, unit: r.unit ?? '', index: r.index, bound: r.bound }));
  for (const m of text.matchAll(/\b([a-z]+)\b(?=(?:[\s-]+([a-z]+))?)/gi)) {
    const v = WORDS[m[1]!.toLowerCase()]; if (v === undefined) continue;
    if (/^(one)$/i.test(m[1]!) && !m[2]) continue;
    const nx = m[2]?.toLowerCase().replace(/e?s$/, '') ?? ''; const u = nx.length > 2 ? U[nx] ?? U[m[2]!.toLowerCase()] : undefined;
    res.push({ raw: u ? `${m[1]} ${m[2]}` : m[1]!, value: u ? v * u[1] : v, dim: u ? u[0] : 'count', unit: u ? nx : '', index: m.index! });
  }
  return res.sort((a, b) => a.index - b.index);
}

export type Match = 'exact' | 'rounded' | 'differs' | 'unit' | 'none';
export function compare(a: Qty, b: Qty): Match {
  if (a.dim !== b.dim) return Math.abs(a.value - b.value) < 1e-9 || rawNum(a) === rawNum(b) ? 'unit' : 'none';
  if (a.dim === 'money' && a.unit !== b.unit) return 'unit';
  const d = Math.abs(a.value - b.value) / Math.max(Math.abs(b.value), 1e-9);
  if (d < 0.0005) return 'exact';
  if (a.dim !== 'money' && a.dim !== 'count' && a.dim !== 'percent' && d <= 0.02) return 'rounded';
  return 'differs';
}
const rawNum = (q: Qty) => parseFloat(q.raw.replace(/[^0-9.]/g, ''));
/** Overall height/width in mm from text like "500 × 280 × 160 mm" */
export function dimensions(text: string): number[] { return quantities(text).filter((q) => q.dim === 'length').map((q) => q.value); }
