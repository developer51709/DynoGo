import {
  ATM_PA,
  ATM_PSI,
  BTU_LB_TO_J_KG,
  HP_PER_RPM_TORQUE,
  KG_TO_LB,
  NM_TO_LBFT,
  PA_PER_PSI,
  R_AIR,
  RHO_AIR_STD,
  W_PER_HP,
} from "./constants";
import { runCycle, type CycleResult, type CylinderState } from "./cycle";
import { fmepBar } from "./friction";
import { FUEL_PROPERTIES } from "./fuels";
import { makeGeometry } from "./geometry";
import { clamp } from "./math";
import { manifoldTempK, mixtureR } from "./thermo";
import type { DynoPoint, DynoResult, EngineParams } from "./types";
import { makeValveTiming } from "./valves";

export function simulatePoint(rpm: number, params: EngineParams): DynoPoint {
  const fuel = FUEL_PROPERTIES[params.fuel_type];
  const ignition = fuel.ignition;
  const g = makeGeometry(params);
  const timing = makeValveTiming(params);

  // A plenum model has no intake-wave tuning, so it over-predicts low-speed
  // breathing. Port velocity and mixture preparation are weak at low rpm;
  // apply a mild intake-flow correction for spark ignition.
  if (ignition === "spark") {
    timing.cdIntake *= clamp(0.80 + 0.20 * (rpm / 3000), 0.80, 1);
  }

  const pInt = ATM_PA + params.boost_psi * PA_PER_PSI;
  const tInt = manifoldTempK(
    params.boost_psi,
    params.intercooler_efficiency
  );
  const pExh = ATM_PA * (1.05 + (0.4 * params.boost_psi) / ATM_PSI);
  const tExh = 850;

  const yfInt = ignition === "spark" ? 1 / (1 + params.afr) : 0;
  const yaInt = ignition === "spark" ? 1 - yfInt : 1;

  // Start at TDC intake with a fresh charge. Three cycles let the residual
  // gas and wall heat transfer settle before the reported cycle.
  const r0 = mixtureR(yaInt, yfInt, 0, ignition);
  const m0 = (pInt * g.vc) / (r0 * tInt);
  let state: CylinderState = {
    mAir: m0 * yaInt,
    mFuel: m0 * yfInt,
    mBurnt: 0,
    T: tInt,
    p: pInt,
  };

  let result: CycleResult | null = null;
  for (let cycle = 0; cycle < 3; cycle++) {
    result = runCycle(
      rpm,
      params,
      g,
      timing,
      state,
      pInt,
      tInt,
      pExh,
      tExh,
      yaInt,
      yfInt
    );
    state = result.state;
  }

  const r = result!;
  const imepNetPa = r.work / g.vdCyl;
  const pmepPa = -r.pumpWork / g.vdCyl;
  const fmep = fmepBar(rpm, g.stroke, r.peakP / 1e5);
  const bmepBar = Math.max(0, imepNetPa / 1e5 - fmep);

  const torqueNm = (bmepBar * 1e5 * g.vdTotal) / (4 * Math.PI);
  const torqueLbFt = torqueNm * NM_TO_LBFT;
  const hp = (torqueLbFt * rpm) / HP_PER_RPM_TORQUE;

  const fuelFlowKgS = r.fuelTotal * (rpm / 2 / 60) * params.cylinders;
  const mafKgS = r.mAirIVC * (rpm / 2 / 60) * params.cylinders;
  const mafLbMin = mafKgS * KG_TO_LB * 60;
  const fuelLbMin = fuelFlowKgS * KG_TO_LB * 60;
  const cfm = mafLbMin / RHO_AIR_STD;

  const rhoInt = pInt / (R_AIR * tInt);
  const ve = r.mAirIVC / (rhoInt * g.vdCyl);
  const fuelEnergy = r.fuelTotal * fuel.lhv * BTU_LB_TO_J_KG;
  const eta = fuelEnergy > 0 ? r.work / fuelEnergy : 0;

  const ihp = (imepNetPa * g.vdTotal * (rpm / 120)) / W_PER_HP;
  const fhp = (fmep * 1e5 * g.vdTotal * (rpm / 120)) / W_PER_HP;
  const bsfc = hp > 1 ? (fuelLbMin * 60) / hp : 99;

  return {
    rpm,
    torque_lbft: Math.max(0, torqueLbFt),
    hp: Math.max(0, hp),
    ve,
    cfm,
    maf_lbmin: mafLbMin,
    fuel_flow_lbmin: fuelLbMin,
    thermal_efficiency: eta,
    fhp,
    ihp,
    bsfc,
    imep_bar: imepNetPa / 1e5,
    pmep_bar: pmepPa / 1e5,
    fmep_bar: fmep,
    bmep_bar: bmepBar,
    peak_pressure_bar: r.peakP / 1e5,
    peak_temp_k: r.peakT,
    ca50: r.ca50,
  };
}

/**
 * Run the full dyno sweep from idle to redline.
 * Uses 50 RPM steps so the sampled curve matches the 50 RPM scrubber.
 */
export function runDyno(params: EngineParams): DynoResult {
  const step = 50;
  const points: DynoPoint[] = [];

  for (let rpm = params.idle_rpm; rpm <= params.redline_rpm; rpm += step) {
    const point = simulatePoint(rpm, params);
    if (Number.isFinite(point.hp) && Number.isFinite(point.torque_lbft)) {
      points.push(point);
    }
  }
  // Always include redline
  if (
    points.length === 0 ||
    points[points.length - 1].rpm < params.redline_rpm
  ) {
    const point = simulatePoint(params.redline_rpm, params);
    if (Number.isFinite(point.hp)) points.push(point);
  }

  if (points.length === 0) {
    return {
      points: [],
      peak_hp: 0,
      peak_hp_rpm: 0,
      peak_torque: 0,
      peak_torque_rpm: 0,
      peak_cfm: 0,
    };
  }

  const peak_hp_point = points.reduce((a, b) => (a.hp > b.hp ? a : b));
  const peak_torque_point = points.reduce((a, b) =>
    a.torque_lbft > b.torque_lbft ? a : b
  );
  const peak_cfm_point = points.reduce((a, b) => (a.cfm > b.cfm ? a : b));

  return {
    points,
    peak_hp: peak_hp_point.hp,
    peak_hp_rpm: peak_hp_point.rpm,
    peak_torque: peak_torque_point.torque_lbft,
    peak_torque_rpm: peak_torque_point.rpm,
    peak_cfm: peak_cfm_point.cfm,
  };
}
