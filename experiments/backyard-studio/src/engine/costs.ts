import type { Item, Material, Project, Range } from './types';
import { COST_BOOK, describe } from './defaults';
import { itemQuantities } from './quantities';
import { MATERIAL_LABEL } from './surfaces';

export type CostSettings = Pick<Project, 'site' | 'costs' | 'allowances' | 'contingencyPct' | 'includeFurniture'>;

export function rate(costs: Project['costs'], key: string): Range {
  const base = COST_BOOK.find((c) => c.key === key);
  const o = costs[key];
  if (o) return o;
  if (!base) throw new Error(`Unknown cost key ${key}`);
  return { low: base.low, likely: base.likely, high: base.high };
}

export interface CostLine extends Range {
  /** stable key used by the bid sheet */
  key: string;
  itemId?: string;
  tag: string;
  label: string;
  qty: number;
  unit: string;
  group: 'Hard surfaces' | 'Fire' | 'Planting' | 'Structures' | 'Furniture you buy' | 'Allowances';
  /** false for things a contractor would not normally price */
  contractor: boolean;
}

export interface CostResult { lines: CostLine[]; subtotal: Range; contingency: Range; total: Range; contractorTotal: Range }

const scale = (r: Range, q: number): Range => ({ low: r.low * q, likely: r.likely * q, high: r.high * q });
const ZERO: Range = { low: 0, likely: 0, high: 0 };
export const addR = (a: Range, b: Range): Range => ({ low: a.low + b.low, likely: a.likely + b.likely, high: a.high + b.high });

export function costOf(items: Item[], s: CostSettings): CostResult {
  const lines: CostLine[] = [];
  for (const { item: it, tag, area, edging } of itemQuantities(items, s.site)) {
    if (it.existing) continue;
    const push = (key: string, qty: number, unit: string, label: string, group: CostLine['group'], contractor = true, suffix = '') =>
      lines.push({ key: tag + suffix, itemId: it.id, tag, label, qty, unit, group, contractor, ...scale(rate(s.costs, key), qty) });
    switch (it.kind) {
      case 'patio': case 'path': {
        const m = it.material ?? 'pavers';
        push(`surface.${m}`, area, 'sq ft', `${describe(it)}, ${MATERIAL_LABEL[m].toLowerCase()}`, 'Hard surfaces'); break;
      }
      case 'firepit': push(`fire.${it.fire ?? 'gas'}`, 1, 'each', describe(it), 'Fire', it.fire !== 'portable'); break;
      case 'bed':
        push('bed', area, 'sq ft', 'Planting bed', 'Planting');
        if (edging > 0.5) push('bed.edging', edging, 'lin ft', 'Bed edging', 'Planting', true, 'e');
        break;
      case 'lawn': push('lawn', area, 'sq ft', 'New sod', 'Planting'); break;
      case 'tree': push('tree', 1, 'each', 'New tree', 'Planting'); break;
      case 'pergola': push('pergola', area, 'sq ft', 'Pergola', 'Structures'); break;
      case 'dining': if (s.includeFurniture) push('dining', it.seats ?? 4, 'seats', describe(it), 'Furniture you buy', false); break;
      case 'seating': if (s.includeFurniture) push(`seat.${it.seat ?? 'chair'}`, 1, 'each', describe(it), 'Furniture you buy', false); break;
    }
  }
  s.allowances.forEach((a) => lines.push({ key: `A:${a.id}`, tag: '+', label: a.label || 'Allowance', qty: 1, unit: 'allowance', group: 'Allowances', contractor: true, low: a.low, likely: a.likely, high: a.high }));
  const subtotal = lines.reduce<Range>(addR, ZERO);
  const contingency = scale(subtotal, s.contingencyPct / 100);
  return { lines, subtotal, contingency, total: addR(subtotal, contingency), contractorTotal: lines.filter((l) => l.contractor).reduce<Range>(addR, ZERO) };
}

export type BudgetState = 'comfortable' | 'likely' | 'stretch' | 'over';
export function budgetState(total: Range, budget: number): { state: BudgetState; text: string; delta: number } {
  const delta = budget - total.likely;
  if (total.high <= budget) return { state: 'comfortable', delta, text: 'Even the high estimate is inside your budget.' };
  if (total.likely <= budget) return { state: 'likely', delta, text: 'The likely figure fits. The high end does not.' };
  if (total.low <= budget) return { state: 'stretch', delta, text: 'The likely figure is over budget. Only low bids would fit.' };
  return { state: 'over', delta, text: 'Even the low estimate is over budget.' };
}

export interface Saving { itemId: string; tag: string; from: Material; to: Material; saves: number }
/** Material swaps, priced by re-running the whole estimate, biggest saving first. */
export function savings(items: Item[], s: CostSettings, max = 3): Saving[] {
  const base = costOf(items, s).total.likely;
  const tag = new Map(itemQuantities(items, s.site).map((q) => [q.item.id, q.tag]));
  const out: Saving[] = [];
  for (const it of items) {
    if (it.existing || (it.kind !== 'patio' && it.kind !== 'path')) continue;
    const from = it.material ?? 'pavers';
    let best: Saving | null = null;
    for (const to of ['pavers', 'concrete', 'gravel', 'flagstone'] as Material[]) {
      if (to === from) continue;
      const saves = base - costOf(items.map((i) => (i.id === it.id ? { ...i, material: to } : i)), s).total.likely;
      if (saves > 50 && (!best || saves > best.saves)) best = { itemId: it.id, tag: tag.get(it.id)!, from, to, saves };
    }
    if (best) out.push(best);
  }
  return out.sort((a, b) => b.saves - a.saves).slice(0, max);
}
