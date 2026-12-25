/** AMC, year ended 31 December 2025, from the company's own results (Form 8-K, 23 February 2026), opened 25 December 2026. All cinemas, all countries. SOURCES.md. */
const ADMISSIONS = 2652.8, FOOD_SALES = 1671.3, FILM_COST = 1275.2, FOOD_COST = 327.0, LOSS = 632.4;   // READ: millions of dollars
export const VISITORS = 219.412;                              // READ: millions. Rounding this to 219 is what turned $2.88 into $2.89
const each = (m: number) => Math.round(m / VISITORS * 100) / 100;
export const TICKET = 12.09, SNACKS = 7.62;                  // READ: ticket money, and food and drink money, per visitor
export const FILM_SHARE = FILM_COST / ADMISSIONS, FOOD_SHARE = FOOD_COST / FOOD_SALES;     // CALC: 48.1% and 19.6%
export const LEFT_T = each(ADMISSIONS - FILM_COST), LEFT_S = each(FOOD_SALES - FOOD_COST);  // CALC: $6.28 and $6.13. ($12.09 × 51.9% gives $6.27, because both numbers were rounded first)
export const TICKET_CHECK = each(ADMISSIONS), SNACKS_CHECK = each(FOOD_SALES);
export const LOSS_EACH = each(LOSS);                         // CALC: $2.88. The year's net loss, mostly raised by one-off refinancing charges
