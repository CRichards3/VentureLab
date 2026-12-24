/** International Standard Atmosphere, troposphere (valid to 11 km). Returns psi. */
export const psiAtFeet = (ft: number) => 14.696 * Math.pow(1 - 0.0065 * ft * 0.3048 / 288.15, 5.25588);
