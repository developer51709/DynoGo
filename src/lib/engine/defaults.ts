import type { EngineParams } from "./types";

export const DEFAULT_PARAMS: EngineParams = {
  displacement_ci: 350,
  cylinders: 8,
  compression_ratio: 10.0,
  bore_in: 4.0,
  stroke_in: 3.48,
  cam_duration: 220,
  lsa: 112,
  ve_preset: 0.5,
  fuel_type: "gasoline",
  afr: 12.8,
  boost_psi: 0,
  intercooler_efficiency: 0.75,
  spark_advance: 18,
  idle_rpm: 700,
  redline_rpm: 6500,
};
