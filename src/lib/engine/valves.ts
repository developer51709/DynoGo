import { IN_TO_M } from "./constants";
import { clamp } from "./math";
import type { EngineParams } from "./types";

export interface ValveTiming {
  ivo: number;
  ivc: number;
  evo: number;
  evc: number;
  duration: number;
  intakeLift: number;
  exhaustLift: number;
  intakeDia: number;
  exhaustDia: number;
  cdIntake: number;
  cdExhaust: number;
}

export function makeValveTiming(params: EngineParams): ValveTiming {
  // Duration at 0.050" lift is shorter than the full open event. Add the
  // opening and closing ramps to get the event length used by the simulation.
  const duration = params.cam_duration + 50;
  const half = duration / 2;
  const ivo = 360 + params.lsa - half;
  const ivc = 360 + params.lsa + half;
  const evo = 360 - params.lsa - half;
  const evc = 360 - params.lsa + half;

  const peakLift = clamp(
    0.36 + (params.cam_duration - 200) * 0.0015,
    0.34,
    0.58
  );
  const cdScale = 0.85 + 0.3 * params.ve_preset;

  return {
    ivo,
    ivc,
    evo,
    evc,
    duration,
    intakeLift: peakLift,
    exhaustLift: peakLift * 0.98,
    intakeDia: 0.50 * params.bore_in,
    exhaustDia: 0.40 * params.bore_in,
    cdIntake: 0.72 * cdScale,
    cdExhaust: 0.68 * cdScale,
  };
}

export function valveLift(
  thetaMod: number,
  open: number,
  duration: number,
  peak: number
): number {
  if (thetaMod <= open || thetaMod >= open + duration) return 0;
  const x = (thetaMod - open) / duration;
  return peak * Math.pow(Math.sin(Math.PI * x), 1.4);
}

export function valveArea(diameterIn: number, liftIn: number): number {
  if (liftIn <= 0) return 0;
  const d = diameterIn * IN_TO_M;
  const l = liftIn * IN_TO_M;
  const curtain = Math.PI * d * l;
  // At high lift the port throat, not the seat annulus, limits the flow.
  const port = (Math.PI / 4) * Math.pow(0.85 * d, 2);
  return Math.min(curtain, port);
}

/**
 * Isentropic mass flow through a valve. Returns kg/s.
 * pUp > pDown is required; the caller swaps the arguments for reverse flow.
 */
export function valveMassFlow(
  pUp: number,
  tUp: number,
  pDown: number,
  area: number,
  cd: number,
  gamma: number,
  r: number
): number {
  if (area <= 0 || pUp <= 0 || pDown >= pUp) return 0;

  const pr = pDown / pUp;
  const critical = Math.pow(2 / (gamma + 1), gamma / (gamma - 1));

  let flux: number;
  if (pr <= critical) {
    flux =
      Math.sqrt(gamma / (r * tUp)) *
      Math.pow(2 / (gamma + 1), (gamma + 1) / (2 * (gamma - 1)));
  } else {
    flux = Math.sqrt(
      (2 * gamma) /
        ((gamma - 1) * r * tUp) *
        (Math.pow(pr, 2 / gamma) - Math.pow(pr, (gamma + 1) / gamma))
    );
  }

  return cd * area * pUp * flux;
}
