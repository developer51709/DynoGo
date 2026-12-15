/**
 * Derive displacement from bore, stroke, and cylinder count.
 * Returns cubic inches.
 */
export function boreStrokeToDisplacement(
  bore_in: number,
  stroke_in: number,
  cylinders: number
): number {
  return (Math.PI / 4) * bore_in * bore_in * stroke_in * cylinders;
}

/** Convert cubic inches to liters. */
export function ciToLiters(ci: number): number {
  return ci * 0.016387;
}

/** Convert liters to cubic inches. */
export function litersToCi(l: number): number {
  return l / 0.016387;
}

export const HP_TO_KW = 0.7457;

/** Convert brake horsepower to kilowatts (1 hp = 745.7 W). */
export function hpToKw(hp: number): number {
  return hp * HP_TO_KW;
}
