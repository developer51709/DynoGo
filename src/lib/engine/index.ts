/**
 * DynoGo Physics Engine
 *
 * A quasi-dimensional, finite-crank-angle simulation of a four-stroke engine.
 * The model follows the sub-model equations used by OpenWAM (CMT-UPV):
 *
 *  - Wiebe heat-release law for spark and compression ignition.
 *  - Woschni heat-transfer correlation with piston, head and liner areas.
 *  - Temperature-dependent gas properties for air, burnt gas and fuel.
 *  - Isentropic valve flow with lift, curtain area and discharge coefficient.
 *  - Chen-Flynn friction mean effective pressure.
 *
 * OpenWAM is GPLv3. No OpenWAM source code is copied here; the physical
 * correlations are implemented independently and cited below.
 *
 * Module map:
 *  - types.ts        shared data shapes
 *  - fuels.ts        fuel properties and mixture windows
 *  - constants.ts    physical constants and unit conversions
 *  - thermo.ts       gas properties, boost temperature and density
 *  - geometry.ts     slider-crank geometry and cylinder volume
 *  - valves.ts       valve timing, lift, area and isentropic flow
 *  - combustion.ts   Wiebe burn fraction and combustion efficiency
 *  - heatTransfer.ts Woschni heat-transfer coefficient
 *  - cycle.ts        the 720° cylinder cycle
 *  - friction.ts     Chen-Flynn friction model
 *  - simulation.ts   point and sweep drivers
 *  - units.ts        displacement and power conversions
 *  - performance.ts  0-60 estimate
 *  - defaults.ts     default engine parameters
 *
 * References:
 *  - OpenWAM, CMT-Motores Térmicos, Universitat Politècnica de València.
 *  - Heywood, J.B. "Internal Combustion Engine Fundamentals" (1988).
 *  - Woschni, G. "A Universally Applicable Equation for the Instantaneous Heat
 *    Transfer Coefficient in the Internal Combustion Engine" (SAE 670931).
 *  - Chen, S.K. and Flynn, P.F. "Development of a Single Cylinder Compression
 *    Ignition Research Engine" (SAE 650733).
 */

export type {
  DynoPoint,
  DynoResult,
  EngineParams,
  FuelProperties,
  FuelType,
  IgnitionType,
} from "./types";

export { FUEL_PROPERTIES } from "./fuels";
export {
  boostDensityRatio,
  manifoldTempF,
  manifoldTempK,
} from "./thermo";
export { runDyno, simulatePoint } from "./simulation";
export {
  boreStrokeToDisplacement,
  ciToLiters,
  HP_TO_KW,
  hpToKw,
  litersToCi,
} from "./units";
export { estimateZeroToSixtySeconds } from "./performance";
export { DEFAULT_PARAMS } from "./defaults";
