/** Sources: SOURCES.md. */
export const LAUNCH = 1977;                                  // SEARCH: 5 September 1977
export const LIGHT_DAY_KM = 299792.458 * 86400 / 1e9;        // CALC: 25.90 billion km
export const MILES_BN = LIGHT_DAY_KM / 1.609344;             // CALC: 16.09 billion miles. READ: NASA says about 16.1 billion miles, reached on 18 November 2026
export const MOON_S = 384400 / 299792.458;                   // CALC from the mean distance: 1.28 s
export const AU_MIN = 499.005 / 60;                          // Standard: light takes 8.317 minutes for one Sun-Earth distance
export const AU = { mars: 1.524, jupiter: 5.203, saturn: 9.537, uranus: 19.19, neptune: 30.07 };   // Standard mean distances from the Sun
export const mins = (k: keyof typeof AU) => (AU[k] - 1) * AU_MIN;   // CALC: as if every planet stood in one line, on our side of the Sun
export const STAR_LY = 4.24, STAR_DAYS = STAR_LY * 365.25;   // READ: NASA, about 4.24 light-years to Proxima Centauri; CALC 1,549 light-days
export const WATTS = 22;                                     // SEARCH: transmitter power, JPL and NRAO say 22 to 23
