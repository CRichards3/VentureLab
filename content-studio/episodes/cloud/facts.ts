/** Sources: docs/facts/THOUSANDFOLD_FACTS.md part B. */
export const WATER = 0.5 / 1000;                             // SEARCH: USGS, kg of liquid water in a cubic metre of cumulus
export const SIDE = 1000;                                    // The cloud in the film: one kilometre each way, as in the USGS example
export const KG = WATER * SIDE ** 3;                         // CALC: 500,000 kg
export const LB = KG * 2.20462;                              // CALC: 1.10 million lb
export const CAR = 4354 / 2.20462;                           // READ: EPA, average new US vehicle, model year 2024, kg, including 300 lb of load
export const CARS = KG / CAR;                                // CALC: 253, said as "250"
export const CUBE = Math.cbrt(KG / 1000);                    // CALC: 7.94 m of water, 26 ft
export const DROP = 20e-6;                                   // SEARCH: a droplet 0.02 mm wide (5 to 10 microns in radius)
export const FALL = .01;                                     // SEARCH: about 1 cm a second; 0.5 to 1.2 across sources
export const UP = [2, 5];                                    // SEARCH: WMO, rising air in a small cumulus, metres a second
export const AIR = 1.06e9 / KG;                              // CALC: air in the same space, standard atmosphere at 1.5 km: 2,120 times the water
export const FILM = KG / 1000 / SIDE ** 2;                   // CALC: 0.5 mm if all of it fell on the ground below
export const CARD = .00076;                                  // Standard bank card thickness, 0.76 mm (ISO 7810). Common reference value; not opened
export const STORM = 1e9 / KG;                               // SEARCH: a big thunderstorm, up to 1 million tonnes: 2,000 of these
