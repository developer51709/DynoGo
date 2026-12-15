import { CI_TO_M3, IN_TO_M } from "./constants";
import type { EngineParams } from "./types";

export interface Geometry {
  bore: number;       // m
  stroke: number;     // m
  crank: number;      // m
  rod: number;        // m
  pistonArea: number; // m²
  vdCyl: number;      // m³
  vdTotal: number;    // m³
  vc: number;         // m³
  cylinders: number;
}

export function makeGeometry(params: EngineParams): Geometry {
  const bore = params.bore_in * IN_TO_M;
  const stroke = params.stroke_in * IN_TO_M;
  const crank = stroke / 2;
  const rod = 1.7 * stroke; // rod/stroke ratio 1.7
  const pistonArea = (Math.PI / 4) * bore * bore;
  const vdTotal = params.displacement_ci * CI_TO_M3;
  const vdCyl = vdTotal / params.cylinders;
  const vc = vdCyl / Math.max(1.01, params.compression_ratio - 1);

  return {
    bore,
    stroke,
    crank,
    rod,
    pistonArea,
    vdCyl,
    vdTotal,
    vc,
    cylinders: params.cylinders,
  };
}

/** Cylinder volume at a crank angle, 0° = TDC firing. [m³] */
export function volumeAt(thetaDeg: number, g: Geometry): number {
  const th = (thetaDeg * Math.PI) / 180;
  const s = Math.sin(th);
  const c = Math.cos(th);
  const x =
    g.crank +
    g.rod -
    g.crank * c -
    Math.sqrt(g.rod * g.rod - g.crank * g.crank * s * s);
  return g.vc + g.pistonArea * x;
}
