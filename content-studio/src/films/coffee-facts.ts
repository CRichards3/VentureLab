/** Worked example, not an average. Price is sourced; every cost below it is an assumption a viewer can argue with. */
export const PRICE = 3.79;      // Toast median, regular hot coffee, Oct 2026 (vendor data): https://pos.toasttab.com/blog/data/coffee-prices
export const INGREDIENTS = 0.90; // vendor pricing guide: beans, milk, syrup, cup and lid, about $0.90
export const CARD = 0.11;        // assumption: about 2.9%
export const LEFT = +(PRICE - INGREDIENTS - CARD).toFixed(2);
export const DAYS = 30;
export const COSTS = [
  { key: 'Rent', month: 4500, col: '#d9a441' },
  { key: 'Wages', month: 12960, col: '#d6452f' },   // one barista at a time, 24 staff hours a day at $18 loaded
  { key: 'Power, water', month: 900, col: '#5fa8d3' },
  { key: 'Insurance, repairs', month: 1200, col: '#e9b7a0' },
  { key: 'Machine loan', month: 1000, col: '#1b1b1b' },
];
/** Cumulative whole cups needed each day after each bill is covered. */
export function cupsPerDay(costs = COSTS, left = LEFT, days = DAYS) { let sum = 0; return costs.map(c => { sum += c.month; return Math.ceil(sum / days / left - 1e-9); }); }
export const BREAK_EVEN = cupsPerDay().at(-1)!;
