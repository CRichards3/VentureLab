/** AMC, full year 2025. All read in search results, not at the source. Notes: docs/facts/SHOP_MATH_FACTS.md part C and SOURCES.md. */
export const TICKET = 12.09, SNACKS = 7.62;                  // SEARCH: revenue per visitor
export const FILM_SHARE = .481, FOOD_SHARE = .196;           // SEARCH: film cost as a share of tickets; cost of the food as a share of food sales
export const FILM = Math.round(TICKET * FILM_SHARE * 100) / 100, FOOD = Math.round(SNACKS * FOOD_SHARE * 100) / 100;   // CALC: $5.82 and $1.49
export const LEFT_T = 6.28, LEFT_S = 6.13;                   // CALC: from unrounded shares
export const NET_LOSS = 632.4e6, VISITORS = 219e6;           // SEARCH: 2025 net loss, mostly raised by a one-off refinancing; attendance
export const LOSS_EACH = NET_LOSS / VISITORS;                // CALC: $2.89
