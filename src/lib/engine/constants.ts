// Standard atmospheric conditions (ISA sea level)
export const RHO_AIR_STD = 0.0765; // lb/ft³ at 59°F, 14.696 psia
export const ATM_PSI = 14.696;      // psia
export const ATM_PA = 101_325;      // Pa
export const AMBIENT_TEMP_K = 288.15;
export const GAMMA_AIR = 1.4;
export const COMPRESSOR_EFFICIENCY = 0.72;

// Unit conversions
export const IN_TO_M = 0.0254;
export const CI_TO_M3 = 1.6387064e-5;
export const PA_PER_PSI = 6894.76;
export const KG_TO_LB = 2.20462;
export const W_PER_HP = 745.7;
export const NM_TO_LBFT = 0.737562;
export const HP_PER_RPM_TORQUE = 5252;
export const BTU_LB_TO_J_KG = 2326; // 1 BTU/lb = 2326 J/kg

// Gas constants from OpenWAM's Constantes.h [J / (kg K)].
export const R_AIR = 287;
export const R_BURNT = 285.4;
export const R_GASOLINE = 72.42;
export const R_DIESEL = 55.95;

// Woschni heat-transfer coefficients.
export const WOSCHNI_C1 = 2.28;
export const WOSCHNI_C2 = 0.001;
export const WOSCHNI_GAS_EXCHANGE_C1 = 6.18;
export const WOSCHNI_GAS_EXCHANGE_C2 = 0.417;

// Representative wall temperatures [K].
export const WALL_TEMP_PISTON_K = 570;
export const WALL_TEMP_HEAD_K = 540;
export const WALL_TEMP_LINER_K = 450;
