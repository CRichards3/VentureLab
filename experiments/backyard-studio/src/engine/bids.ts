import type { Bid } from './types';
import type { CostLine } from './costs';
import { roundMoney } from './format';

export interface ScopeLine { key: string; tag: string; label: string; qty: number | null; unit: string; likely: number | null; low: number | null; high: number | null }

/** Work that sits outside the drawing but swings bids. No estimate of ours is attached to these. */
export const GENERAL_LINES: ScopeLine[] = [
  { key: 'G1', tag: 'G1', label: 'Clear and remove what is there now', qty: null, unit: 'lump', likely: null, low: null, high: null },
  { key: 'G2', tag: 'G2', label: 'Haul away excavated soil', qty: null, unit: 'lump', likely: null, low: null, high: null },
  { key: 'G3', tag: 'G3', label: 'Permits, inspections, utility locates', qty: null, unit: 'lump', likely: null, low: null, high: null },
];

export const BID_QUESTIONS: { key: string; q: string }[] = [
  { key: 'base', q: 'Compacted base depth, in inches' },
  { key: 'edge', q: 'Edge restraint included? Type' },
  { key: 'drain', q: 'How surface water leaves the paving' },
  { key: 'access', q: 'Machinery or hand carry through the gate' },
  { key: 'subs', q: 'Gas and electrical: who does it, license no.' },
  { key: 'warranty', q: 'Workmanship warranty, in years' },
  { key: 'start', q: 'Start date and working days on site' },
  { key: 'pay', q: 'Deposit and payment stages' },
];

export function scopeLines(lines: CostLine[]): ScopeLine[] {
  return [
    ...GENERAL_LINES,
    ...lines.filter((l) => l.contractor).map((l) => ({ key: l.key, tag: l.tag, label: l.label, qty: l.unit === 'allowance' ? null : l.qty, unit: l.unit === 'allowance' ? 'lump' : l.unit, likely: l.likely, low: l.low, high: l.high })),
  ];
}

export interface BidResult {
  bid: Bid;
  quoted: number;
  /** scope lines left blank */
  missing: ScopeLine[];
  /** our likely figure for the blank lines that have one */
  filled: number;
  /** quoted + filled: what the bid might cost if it covered everything */
  levelled: number;
  /** lines priced outside our low-high range */
  outliers: { line: ScopeLine; price: number; dir: 'above' | 'below' }[];
  started: boolean;
}

export function levelBid(bid: Bid, scope: ScopeLine[]): BidResult {
  let quoted = bid.extras || 0, filled = 0;
  const missing: ScopeLine[] = [], outliers: BidResult['outliers'] = [];
  for (const line of scope) {
    const p = bid.prices[line.key];
    if (p === null || p === undefined) { missing.push(line); filled += roundMoney(line.likely ?? 0); /* the figure shown on the sheet, so the column adds up */ continue; }
    quoted += p;
    if (line.high !== null && p > line.high * 1.02) outliers.push({ line, price: p, dir: 'above' });
    if (line.low !== null && p > 0 && p < line.low * 0.98) outliers.push({ line, price: p, dir: 'below' });
  }
  const started = bid.extras > 0 || scope.some((l) => bid.prices[l.key] != null);
  return { bid, quoted, missing, filled, levelled: quoted + filled, outliers, started };
}

/** Does the cheapest headline price stay cheapest once every bid covers the same work? */
export function verdict(rs: BidResult[]): { cheapestQuoted: BidResult; cheapestLevelled: BidResult; flips: boolean } | null {
  const live = rs.filter((r) => r.started);
  if (live.length < 2) return null;
  const q = live.reduce((a, b) => (b.quoted < a.quoted ? b : a)), l = live.reduce((a, b) => (b.levelled < a.levelled ? b : a));
  return { cheapestQuoted: q, cheapestLevelled: l, flips: q !== l };
}
