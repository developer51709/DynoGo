import { burnFraction, combustionEfficiency } from "./combustion";
import {
  BTU_LB_TO_J_KG,
  R_BURNT,
  WALL_TEMP_HEAD_K,
  WALL_TEMP_LINER_K,
  WALL_TEMP_PISTON_K,
  WOSCHNI_C2,
  WOSCHNI_GAS_EXCHANGE_C1,
} from "./constants";
import { FUEL_PROPERTIES } from "./fuels";
import { volumeAt, type Geometry } from "./geometry";
import { woschniH } from "./heatTransfer";
import { clamp } from "./math";
import {
  mixtureCv,
  mixtureGamma,
  mixtureH,
  mixtureR,
  mixtureU,
} from "./thermo";
import type { EngineParams } from "./types";
import {
  valveArea,
  valveLift,
  valveMassFlow,
  type ValveTiming,
} from "./valves";

export interface CylinderState {
  mAir: number;
  mFuel: number;
  mBurnt: number;
  T: number;
  p: number;
}

export interface CycleResult {
  state: CylinderState;
  work: number;       // J, net indicated work over 720°
  pumpWork: number;   // J, gas-exchange work (negative)
  peakP: number;      // Pa
  peakT: number;      // K
  ca50: number | null;
  mAirIVC: number;
  fuelTotal: number;
  fuelBurned: number;
  pIVC: number;
  vIVC: number;
}

export function runCycle(
  rpm: number,
  params: EngineParams,
  g: Geometry,
  timing: ValveTiming,
  initial: CylinderState,
  pInt: number,
  tInt: number,
  pExh: number,
  tExh: number,
  yaInt: number,
  yfInt: number
): CycleResult {
  const fuel = FUEL_PROPERTIES[params.fuel_type];
  const ignition = fuel.ignition;
  const lhv = fuel.lhv * BTU_LB_TO_J_KG;
  const stoich = fuel.stoich_afr;
  const lambda = params.afr / stoich;
  const etaLean = combustionEfficiency(lambda, ignition);

  const dTheta = 1; // crank-angle step, degrees
  const dt = dTheta / (6 * rpm); // seconds per degree at this speed
  const meanPistonSpeed = (2 * g.stroke * rpm) / 60;

  const burnStart = 720 - params.spark_advance;
  const burnDuration =
    ignition === "compression"
      ? clamp(60 + rpm / 250, 55, 95)
      : clamp(50 + rpm / 300, 45, 85);

  const injectionStart = 720 - params.spark_advance;
  const injectionDuration = 20;

  let state: CylinderState = { ...initial };
  let work = 0;
  let pumpWork = 0;
  let peakP = 0;
  let peakT = 0;
  let ca50: number | null = null;
  let mAirIVC = 0;
  let fuelTotal = 0;
  let fuelBurned = 0;
  let pIVC = pInt;
  let vIVC = g.vc;
  let prevThetaMod = 360;
  let prevBurnedFraction = 0;

  for (let step = 0; step < 720; step++) {
    const theta = 360 + step;
    const thetaMod = theta % 720;
    const vOld = volumeAt(thetaMod, g);
    const vNew = volumeAt(thetaMod + dTheta, g);
    const dV = vNew - vOld;

    const pOld = state.p;
    const tOld = state.T;
    const mOld = state.mAir + state.mFuel + state.mBurnt;
    const yaOld = mOld > 0 ? state.mAir / mOld : 0;
    const yfOld = mOld > 0 ? state.mFuel / mOld : 0;
    const ybOld = mOld > 0 ? state.mBurnt / mOld : 0;

    let dmAirIn = 0;
    let dmFuelIn = 0;
    let dmBurntIn = 0;
    let dmOut = 0;
    let dH = 0;

    // ── intake valve ──
    const liftInt = valveLift(
      thetaMod,
      timing.ivo,
      timing.duration,
      timing.intakeLift
    );
    if (liftInt > 0) {
      const area = valveArea(timing.intakeDia, liftInt);
      if (pInt > pOld) {
        const gammaInt = mixtureGamma(tInt, yaInt, yfInt, 0, ignition);
        const rInt = mixtureR(yaInt, yfInt, 0, ignition);
        const mdot = valveMassFlow(
          pInt,
          tInt,
          pOld,
          area,
          timing.cdIntake,
          gammaInt,
          rInt
        );
        const dm = mdot * dt;
        dmAirIn += dm * yaInt;
        dmFuelIn += dm * yfInt;
        dH += mixtureH(tInt, yaInt, yfInt, 0, ignition) * dm;
      } else if (pOld > pInt) {
        const gammaCyl = mixtureGamma(tOld, yaOld, yfOld, ybOld, ignition);
        const rCyl = mixtureR(yaOld, yfOld, ybOld, ignition);
        const mdot = valveMassFlow(
          pOld,
          tOld,
          pInt,
          area,
          timing.cdIntake,
          gammaCyl,
          rCyl
        );
        const dm = Math.min(mdot * dt, 0.5 * mOld);
        dmOut += dm;
        dH -= mixtureH(tOld, yaOld, yfOld, ybOld, ignition) * dm;
      }
    }

    // ── exhaust valve ──
    const liftExh = valveLift(
      thetaMod,
      timing.evo,
      timing.duration,
      timing.exhaustLift
    );
    if (liftExh > 0) {
      const area = valveArea(timing.exhaustDia, liftExh);
      if (pOld > pExh) {
        const gammaCyl = mixtureGamma(tOld, yaOld, yfOld, ybOld, ignition);
        const rCyl = mixtureR(yaOld, yfOld, ybOld, ignition);
        const mdot = valveMassFlow(
          pOld,
          tOld,
          pExh,
          area,
          timing.cdExhaust,
          gammaCyl,
          rCyl
        );
        const dm = Math.min(mdot * dt, 0.5 * mOld);
        dmOut += dm;
        dH -= mixtureH(tOld, yaOld, yfOld, ybOld, ignition) * dm;
      } else if (pExh > pOld) {
        const gammaExh = mixtureGamma(tExh, 0, 0, 1, ignition);
        const mdot = valveMassFlow(
          pExh,
          tExh,
          pOld,
          area,
          timing.cdExhaust,
          gammaExh,
          R_BURNT
        );
        const dm = mdot * dt;
        dmBurntIn += dm;
        dH += mixtureH(tExh, 0, 0, 1, ignition) * dm;
      }
    }

    // ── diesel injection ──
    if (
      ignition === "compression" &&
      fuelTotal > 0 &&
      theta >= injectionStart &&
      theta < injectionStart + injectionDuration
    ) {
      dmFuelIn += fuelTotal / injectionDuration;
    }

    // ── mass update ──
    let mAir = state.mAir + dmAirIn - dmOut * yaOld;
    let mFuel = state.mFuel + dmFuelIn - dmOut * yfOld;
    let mBurnt = state.mBurnt + dmBurntIn - dmOut * ybOld;
    mAir = Math.max(0, mAir);
    mFuel = Math.max(0, mFuel);
    mBurnt = Math.max(0, mBurnt);

    // ── combustion ──
    let qComb = 0;
    const combusting =
      fuelTotal > 0 && theta > burnStart && theta < burnStart + burnDuration;
    if (combusting) {
      const x = burnFraction(theta, burnStart, burnDuration, ignition);
      const target = x * fuelTotal;
      let burn = Math.max(0, target - fuelBurned);
      burn = Math.min(burn, mFuel, mAir / stoich);
      if (burn > 0) {
        mFuel -= burn;
        mAir -= burn * stoich;
        mBurnt += burn * (1 + stoich);
        fuelBurned += burn;
        qComb = burn * lhv * etaLean;
      }
    }

    const mNew = mAir + mFuel + mBurnt;
    const yaNew = mNew > 0 ? mAir / mNew : 0;
    const yfNew = mNew > 0 ? mFuel / mNew : 0;
    const ybNew = mNew > 0 ? mBurnt / mNew : 0;

    // ── Woschni heat transfer ──
    const gasExchange = thetaMod >= 180 && thetaMod <= 540;
    let combustionVelocity = 0;
    if (!gasExchange && combusting) {
      const pMot = pIVC * Math.pow(vIVC / vOld, 1.36);
      const deltaP = Math.max(0, pOld - pMot);
      const rCyl = mixtureR(yaOld, yfOld, ybOld, ignition);
      combustionVelocity =
        (WOSCHNI_C2 * deltaP * g.vdCyl) / Math.max(1e-9, mOld * rCyl);
    }
    const htc = woschniH(
      pOld,
      tOld,
      g.bore,
      gasExchange
        ? WOSCHNI_GAS_EXCHANGE_C1 * meanPistonSpeed
        : meanPistonSpeed,
      combustionVelocity
    );
    const areaPiston = g.pistonArea;
    const areaHead = g.pistonArea;
    const areaLiner = (4 * Math.max(0, vOld - g.vc)) / g.bore;
    const qHt =
      htc *
      (areaPiston * (WALL_TEMP_PISTON_K - tOld) +
        areaHead * (WALL_TEMP_HEAD_K - tOld) +
        areaLiner * (WALL_TEMP_LINER_K - tOld)) *
      dt;

    // ── energy equation ──
    const uOld = mixtureU(tOld, yaOld, yfOld, ybOld, ignition);
    const uTarget = mOld * uOld - pOld * dV + dH + qComb + qHt;

    let tNew = tOld;
    for (let iter = 0; iter < 4; iter++) {
      const u = mixtureU(tNew, yaNew, yfNew, ybNew, ignition);
      const cv = mixtureCv(tNew, yaNew, yfNew, ybNew, ignition);
      const f = mNew * u - uTarget;
      const df = Math.max(1e-9, mNew * cv);
      tNew = clamp(tNew - f / df, 200, 3500);
    }

    const rNew = mixtureR(yaNew, yfNew, ybNew, ignition);
    const pNew = (mNew * rNew * tNew) / Math.max(1e-12, vNew);

    const dW = 0.5 * (pOld + pNew) * dV;
    work += dW;
    if (gasExchange) pumpWork += dW;

    if (pNew > peakP) peakP = pNew;
    if (tNew > peakT) peakT = tNew;

    // ── IVC: trapped air and fuel determine the rest of the cycle ──
    if (prevThetaMod < timing.ivc && thetaMod >= timing.ivc) {
      mAirIVC = mAir;
      pIVC = pNew;
      vIVC = vNew;
      fuelTotal =
        ignition === "compression" ? mAir / params.afr : mFuel;
    }

    // ── CA50 ──
    const burnedFraction = fuelTotal > 0 ? fuelBurned / fuelTotal : 0;
    if (
      ca50 == null &&
      prevBurnedFraction < 0.5 &&
      burnedFraction >= 0.5
    ) {
      ca50 = thetaMod > 180 ? thetaMod - 720 : thetaMod;
    }
    prevBurnedFraction = burnedFraction;

    state = { mAir, mFuel, mBurnt, T: tNew, p: pNew };
    prevThetaMod = thetaMod;
  }

  return {
    state,
    work,
    pumpWork,
    peakP,
    peakT,
    ca50,
    mAirIVC,
    fuelTotal,
    fuelBurned,
    pIVC,
    vIVC,
  };
}
