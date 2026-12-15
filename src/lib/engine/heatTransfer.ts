import { WOSCHNI_C1 } from "./constants";

/**
 * Woschni heat-transfer coefficient. [W / (m² K)]
 * p in Pa, T in K, bore in m, speed in m/s.
 */
export function woschniH(
  p: number,
  T: number,
  bore: number,
  meanPistonSpeed: number,
  combustionVelocity: number
): number {
  const w = Math.max(0.1, WOSCHNI_C1 * meanPistonSpeed + combustionVelocity);
  return (
    0.012 *
    Math.pow(p, 0.8) *
    Math.pow(T, -0.53) *
    Math.pow(bore, -0.2) *
    Math.pow(w, 0.8)
  );
}
