import type { FuelProperties, FuelType } from "./types";

// Fuel properties from literature.
//
// Each fuel carries its own usable air-fuel window so the UI cannot ask for a
// mixture the engine could never run: E85 needs to reach its 9.8:1 stoichiometry
// (and richer), while diesel only ever runs lean. The windows are centred on the
// mixture that makes peak power for spark ignition (~λ 0.85).
export const FUEL_PROPERTIES: Record<FuelType, FuelProperties> = {
  gasoline: {
    label: "Gasoline (91/93 Pump)",
    lhv: 18_900,
    stoich_afr: 14.7,
    ron: 93,
    density: 6.17,
    ignition: "spark",
    afr_min: 10.5, // λ 0.71
    afr_max: 16.5, // λ 1.12
    afr_default: 12.8, // λ 0.87
  },
  e30: {
    label: "E30 (30% Ethanol)",
    lhv: 17_100,
    stoich_afr: 13.4,
    ron: 100,
    density: 6.33,
    ignition: "spark",
    afr_min: 9.5, // λ 0.71
    afr_max: 15.0, // λ 1.12
    afr_default: 11.7, // λ 0.87
  },
  e85: {
    label: "E85 (85% Ethanol)",
    lhv: 12_600,
    stoich_afr: 9.8,
    ron: 105,
    density: 6.59,
    ignition: "spark",
    afr_min: 7.0, // λ 0.71
    afr_max: 11.0, // λ 1.12
    afr_default: 8.5, // λ 0.87
  },
  race_gas: {
    label: "Race Gas (C16)",
    lhv: 18_500,
    stoich_afr: 15.1,
    ron: 116,
    density: 6.34,
    ignition: "spark",
    afr_min: 10.8, // λ 0.72
    afr_max: 17.0, // λ 1.13
    afr_default: 13.1, // λ 0.87
  },
  diesel: {
    label: "Diesel",
    lhv: 18_500,
    stoich_afr: 14.5,
    ron: 25, // CN ~50 — not knock-limited
    density: 7.09,
    ignition: "compression",
    afr_min: 16.0, // λ 1.10 — smoke limit, always lean
    afr_max: 32.0, // λ 2.21
    afr_default: 22.0, // λ 1.52
  },
};
