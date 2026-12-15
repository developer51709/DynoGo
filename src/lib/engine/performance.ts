import { hpToKw } from "./units";

/** Reference vehicle mass for the 0-60 estimate, in kg (~3,500 lb). */
const ZERO_SIXTY_REFERENCE_MASS_KG = 1600;

/**
 * Rough 0-60 mph estimate from peak crank horsepower.
 *
 * A dyno measures engine output, not vehicle acceleration, so this assumes a
 * fixed reference car and a single effectiveness factor rather than claiming a
 * measured result. Effective power is ~45% of peak at the wheels once drivetrain
 * loss, a traction-limited launch, shift gaps and drag are accounted for.
 *
 * Energy method: ½·m·v² = η·P·t  →  t = m·v² / (2·η·P)
 */
export function estimateZeroToSixtySeconds(peakHp: number): number | null {
  if (!(peakHp > 1)) return null;

  const targetSpeed = 26.82; // m/s, i.e. 60 mph
  const effectiveWatts = 0.45 * hpToKw(peakHp) * 1000;

  return (
    (ZERO_SIXTY_REFERENCE_MASS_KG * targetSpeed * targetSpeed) /
    (2 * effectiveWatts)
  );
}
