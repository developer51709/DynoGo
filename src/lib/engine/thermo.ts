import {
  AMBIENT_TEMP_K,
  ATM_PSI,
  COMPRESSOR_EFFICIENCY,
  GAMMA_AIR,
  R_AIR,
  R_BURNT,
  R_DIESEL,
  R_GASOLINE,
} from "./constants";
import { clamp } from "./math";
import type { IgnitionType } from "./types";

/**
 * Manifold charge temperature after compression and intercooling, in Kelvin.
 *
 * Compressor outlet follows the isentropic relation
 *   T_out = T_amb · (1 + (PR^((γ−1)/γ) − 1) / η_c)
 * and the intercooler then removes a fraction of the temperature rise equal to
 * its effectiveness:
 *   T_man = T_out − η_ic · (T_out − T_amb)
 */
export function manifoldTempK(
  boost_psi: number,
  intercooler_efficiency: number
): number {
  if (boost_psi <= 0) return AMBIENT_TEMP_K;

  const pressure_ratio = 1 + boost_psi / ATM_PSI;
  const outlet_k =
    AMBIENT_TEMP_K *
    (1 +
      (Math.pow(pressure_ratio, (GAMMA_AIR - 1) / GAMMA_AIR) - 1) /
        COMPRESSOR_EFFICIENCY);

  const ic = Math.min(1, Math.max(0, intercooler_efficiency));
  return outlet_k - ic * (outlet_k - AMBIENT_TEMP_K);
}

/** Manifold charge temperature in °F, for display. */
export function manifoldTempF(
  boost_psi: number,
  intercooler_efficiency: number
): number {
  return (manifoldTempK(boost_psi, intercooler_efficiency) - 273.15) * 1.8 + 32;
}

/**
 * Charge density ratio relative to ambient — how much more air mass the engine
 * ingests per unit of VE than it would naturally aspirated.
 */
export function boostDensityRatio(
  boost_psi: number,
  intercooler_efficiency: number
): number {
  if (boost_psi <= 0) return 1;

  const pressure_ratio = 1 + boost_psi / ATM_PSI;
  return (
    pressure_ratio *
    (AMBIENT_TEMP_K / manifoldTempK(boost_psi, intercooler_efficiency))
  );
}

/**
 * Specific heat at constant volume for air, from OpenWAM's JANAF fit.
 * [J / (kg K)]
 */
function cvAir(T: number): number {
  const r = Math.sqrt(T);
  return (
    -10.4199 * r +
    2522.88 +
    (-67227.1 * r + 917124.4 - 4174853.6 / r) / T
  );
}

/** Burnt-gas cv from OpenWAM's polynomial fit. [J / (kg K)] */
function cvBurnt(T: number): number {
  return 641.154 + T * (0.43045 + T * (-0.0001125 + T * 8.979e-9));
}

/** Fuel-vapour cv from OpenWAM's NIST fits. [J / (kg K)] */
function cvFuel(T: number, ignition: IgnitionType): number {
  if (ignition === "compression") {
    // Diesel C10.8H18.7
    return (
      -256.4 +
      T * (6.95372 + T * (-0.00404715 + T * 0.000000910259)) +
      1458487 / (T * T)
    );
  }
  // Octane from the NIST database (1 bar).
  return (
    ((4.2e-7 * T - 2.524e-3) * T + 5.834) * T +
    189 -
    R_GASOLINE
  );
}

const T_TABLE_MIN = 250;
const T_TABLE_MAX = 3500;
const T_TABLE_STEP = 5;
const T_TABLE_N = Math.floor((T_TABLE_MAX - T_TABLE_MIN) / T_TABLE_STEP) + 1;

/** Build an internal-energy table by integrating cv from 250 K. */
function buildUTable(cv: (T: number) => number): Float64Array {
  const table = new Float64Array(T_TABLE_N);
  table[0] = 0;
  for (let i = 1; i < T_TABLE_N; i++) {
    const t0 = T_TABLE_MIN + (i - 1) * T_TABLE_STEP;
    const t1 = t0 + T_TABLE_STEP;
    table[i] = table[i - 1] + 0.5 * (cv(t0) + cv(t1)) * T_TABLE_STEP;
  }
  return table;
}

const U_AIR = buildUTable(cvAir);
const U_BURNT = buildUTable(cvBurnt);
const U_GASOLINE = buildUTable((T) => cvFuel(T, "spark"));
const U_DIESEL = buildUTable((T) => cvFuel(T, "compression"));

function uOf(table: Float64Array, T: number): number {
  const x = (clamp(T, T_TABLE_MIN, T_TABLE_MAX) - T_TABLE_MIN) / T_TABLE_STEP;
  const i = Math.min(T_TABLE_N - 2, Math.floor(x));
  const f = x - i;
  return table[i] * (1 - f) + table[i + 1] * f;
}

export function mixtureR(
  ya: number,
  yf: number,
  yb: number,
  ignition: IgnitionType
): number {
  const rf = ignition === "compression" ? R_DIESEL : R_GASOLINE;
  return ya * R_AIR + yf * rf + yb * R_BURNT;
}

export function mixtureCv(
  T: number,
  ya: number,
  yf: number,
  yb: number,
  ignition: IgnitionType
): number {
  return ya * cvAir(T) + yf * cvFuel(T, ignition) + yb * cvBurnt(T);
}

export function mixtureU(
  T: number,
  ya: number,
  yf: number,
  yb: number,
  ignition: IgnitionType
): number {
  const uf = ignition === "compression" ? U_DIESEL : U_GASOLINE;
  return ya * uOf(U_AIR, T) + yf * uOf(uf, T) + yb * uOf(U_BURNT, T);
}

export function mixtureH(
  T: number,
  ya: number,
  yf: number,
  yb: number,
  ignition: IgnitionType
): number {
  return (
    mixtureU(T, ya, yf, yb, ignition) +
    mixtureR(ya, yf, yb, ignition) * T
  );
}

export function mixtureGamma(
  T: number,
  ya: number,
  yf: number,
  yb: number,
  ignition: IgnitionType
): number {
  const cv = mixtureCv(T, ya, yf, yb, ignition);
  return 1 + mixtureR(ya, yf, yb, ignition) / cv;
}
