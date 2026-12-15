import { clamp } from "./math";
import type { IgnitionType } from "./types";

/** Normalised Wiebe burned fraction. */
function wiebe(x: number, m: number, c: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return 1 - Math.exp(-c * Math.pow(x, m + 1));
}

/**
 * Cumulative burned fraction. Spark ignition uses one Wiebe function.
 * Compression ignition uses a small premixed Wiebe plus a larger diffusion
 * Wiebe, which gives the initial pressure spike of a diesel.
 */
export function burnFraction(
  theta: number,
  start: number,
  duration: number,
  ignition: IgnitionType
): number {
  if (theta <= start) return 0;
  if (theta >= start + duration) return 1;

  if (ignition === "compression") {
    const x1 = clamp((theta - start) / (0.25 * duration), 0, 1);
    const x2 = clamp(
      (theta - start - 0.1 * duration) / (0.75 * duration),
      0,
      1
    );
    return 0.15 * wiebe(x1, 2, 5) + 0.85 * wiebe(x2, 0.8, 5);
  }

  return wiebe((theta - start) / duration, 2, 5);
}

/** Heat-release efficiency for lean mixtures. Rich mixtures are air-limited. */
export function combustionEfficiency(
  lambda: number,
  ignition: IgnitionType
): number {
  if (ignition === "compression") return 0.98;
  if (lambda <= 1.05) return 1;
  return clamp(1 - 0.9 * Math.pow(lambda - 1.05, 2), 0.6, 1);
}
