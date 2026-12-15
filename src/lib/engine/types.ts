export type FuelType = "gasoline" | "e85" | "race_gas" | "diesel" | "e30";

export type IgnitionType = "spark" | "compression";

export interface FuelProperties {
  label: string;
  lhv: number;        // Lower Heating Value in BTU/lb
  stoich_afr: number; // Stoichiometric Air-Fuel Ratio
  ron: number;        // Research Octane Number (affects knock limit, compression)
  density: number;    // lb/gallon
  ignition: IgnitionType;
  afr_min: number;    // richest selectable AFR (lowest number)
  afr_max: number;    // leanest selectable AFR (highest number)
  afr_default: number; // sensible starting mixture, near peak power
}

export interface EngineParams {
  // Geometry
  displacement_ci: number;   // Cubic inches
  cylinders: number;
  compression_ratio: number;
  bore_in: number;           // Inches
  stroke_in: number;         // Inches

  // Cam / Induction
  cam_duration: number;      // Degrees (at 0.050" lift) — 180 to 320
  lsa: number;               // Lobe Separation Angle (degrees) — 108 to 118
  ve_preset: number;         // 0-1 multiplier (port flow quality)

  // Fuel & Mixture
  fuel_type: FuelType;
  afr: number;               // Air-Fuel Ratio (lambda = afr / stoich_afr)
  boost_psi: number;         // Boost pressure (0 = N/A)
  intercooler_efficiency: number; // 0.0 to 1.0

  // Combustion
  spark_advance: number;     // Degrees BTDC (spark for SI, injection for diesel)

  // Operating range
  idle_rpm: number;
  redline_rpm: number;
}

export interface DynoPoint {
  rpm: number;
  torque_lbft: number;
  hp: number;
  ve: number;
  cfm: number;
  maf_lbmin: number;
  fuel_flow_lbmin: number;
  thermal_efficiency: number;
  fhp: number;
  ihp: number;
  bsfc: number;
  imep_bar: number;
  pmep_bar: number;
  fmep_bar: number;
  bmep_bar: number;
  peak_pressure_bar: number;
  peak_temp_k: number;
  ca50: number | null;
}

export interface DynoResult {
  points: DynoPoint[];
  peak_hp: number;
  peak_hp_rpm: number;
  peak_torque: number;
  peak_torque_rpm: number;
  peak_cfm: number;
}
