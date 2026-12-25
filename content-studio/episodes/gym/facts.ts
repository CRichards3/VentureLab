/** One average club. Sources: docs/facts/SHOP_MATH_FACTS.md part B. All read in search results, not at the source. */
export const MEMBERS_ALL = 21.5e6, CLUBS = 2962;             // SEARCH: Planet Fitness, 30 September 2026
export const MEMBERS = 7260;                                 // CALC: 21.5M / 2,962 = 7,259
export const PRICE = 15;                                     // SEARCH: cheapest plan, "from $15" a month, December 2026
export const AREA = 20000, PER_PERSON = 50;                  // SEARCH: typical club, sq ft; building-code allowance for exercise rooms, sq ft
export const ROOM = AREA / PER_PERSON;                       // ILLUSTRATIVE: 400 people at once. Not a posted limit
export const GYMS = Math.floor(MEMBERS / ROOM), WAITING = MEMBERS - GYMS * ROOM;   // CALC: 18 full gyms hold 7,200 and leave 60
export const DAYS_A_YEAR = 78.5, DAILY = DAYS_A_YEAR / 365;  // SEARCH: average US gym member, 2024, all gyms. 21.5% on an average day
export const GAP = .61;                                      // ASSUMPTION: one person every two feet
export const LINE_MILES = (MEMBERS - ROOM) * GAP / 1609.34;  // CALC: 2.6 miles
export const MONTH = MEMBERS * PRICE;                        // CALC: $108,900, if every member has the cheapest plan
export const ALONE = MONTH / ROOM;                           // CALC: $272.25 each, if only 400 joined
