/** One example shop. PRICE and FEE are published figures, read on the companies' own pages on 25 December 2026; the rest are assumptions inside the ranges in docs/facts/SHOP_MATH_FACTS.md. */
export const PRICE = 3.79;                                   // VERIFIED (opened): Toast median, regular hot coffee, October 2026. November is 3.80
export const GOODS = 0.90;                                   // IN RANGE: beans, milk, cup, lid, sleeve
export const FEE_PCT = 0.026, FEE_FIXED = 0.15;              // VERIFIED (opened): Square Free plan, tap, dip or swipe
export const FEE = Math.round((PRICE * FEE_PCT + FEE_FIXED) * 100) / 100;        // 0.25, from 0.2485. Rounding does not change 260 or 323
export const LEFT = Math.round((PRICE - GOODS - FEE) * 100) / 100;               // 2.64
export const DAYS = 30;                                      // HYPOTHETICAL: open every day of a 30-day month
export const BILLS = [
  { key: 'rent', name: 'RENT', month: 4500, color: '#e8a92c' },                  // IN RANGE
  { key: 'wages', name: 'WAGES', month: 12960, color: '#dd4a33' },               // IN RANGE: two people, 12 hours, $18 loaded
  { key: 'power', name: 'POWER', month: 900, color: '#3f9ec9' },                 // HYPOTHETICAL
  { key: 'repairs', name: 'REPAIRS', month: 1200, color: '#f0b49c' },            // HYPOTHETICAL: insurance and repairs
  { key: 'loan', name: 'LOAN', month: 1000, color: '#27333f' },                  // HYPOTHETICAL: equipment loan
];
export const OWNER = 5000;                                   // HYPOTHETICAL: owner's pay, before tax
export const MONTH = BILLS.reduce((a, b) => a + b.month, 0); // 20,560
export const DAY = MONTH / DAYS;                             // 685.33
const cups = (month: number) => Math.ceil(month / DAYS / LEFT - 1e-9);
export const CUM = BILLS.map((_, i) => cups(BILLS.slice(0, i + 1).reduce((a, b) => a + b.month, 0)));   // 57 221 232 247 260
export const BREAK_EVEN = CUM[CUM.length - 1];
export const WITH_OWNER = cups(MONTH + OWNER);               // 323
export const balance = (n: number) => n * LEFT - DAY;        // what today is worth after n cups
export const COLS = 13, ROWS = BREAK_EVEN / COLS;            // 20 full rows: the last cup completes the wall
