# DynoGo

A browser-based engine dyno simulation tool built for accuracy, clarity, and usability — inspired by the old desktop dyno software that used to run on machines that no longer support it.

**[Live Demo →](https://dyno.nyxen.dev/)**

---

## What it does

DynoGo simulates a full engine dyno sweep — torque and horsepower curves across the RPM range — entirely in the browser. No server, no account, no install. Works on a phone or a desktop.

Inputs you can tune:

| Category | Controls |
|---|---|
| **Engine Geometry** | Displacement, bore, stroke, cylinders, compression ratio |
| **Camshaft** | Duration (at 0.050"), lobe separation angle (LSA), port flow quality |
| **Combustion** | Spark advance (or injection timing for diesel) |
| **Fuel & Mixture** | Fuel type (pump gas, E30, E85, race gas, diesel), air-fuel ratio |
| **Forced Induction** | Boost pressure (psi), intercooler efficiency |
| **RPM Range** | Idle RPM, redline RPM |

Outputs updated in real time:

- Animated torque & HP curves on a Canvas graph
- Peak HP and torque with RPM
- Live data scrubber — inspect HP, torque, VE, CFM, MAF, fuel flow, indicated efficiency, IMEP, PMEP, FMEP, peak pressure, peak temperature, CA50, friction HP, and BSFC at any RPM point
- Performance estimates (0–60 for a 1,600 kg reference car, peak power in kW, peak CFM)

---

## Physics

DynoGo runs a finite-crank-angle, quasi-dimensional simulation of one cylinder over a full 720° four-stroke cycle. The cycle repeats until the residual gas and wall temperatures settle, then the engine sweeps from idle to redline. The sub-models follow the equations used by [OpenWAM](https://github.com/CMT-UPV/OpenWAM) (CMT-UPV). No OpenWAM source code is copied; the correlations are implemented independently.

| Model | Method |
|---|---|
| **Cylinder volume** | Slider-crank geometry with a 1.7 rod/stroke ratio |
| **Gas exchange** | Isentropic valve flow with lift, curtain area, seat area, and discharge coefficients; intake and exhaust plenums |
| **Combustion** | Wiebe heat-release law; one Wiebe for spark ignition, premixed + diffusion Wiebe for diesel |
| **Heat transfer** | Woschni correlation with piston, head, and liner areas and wall temperatures |
| **Gas properties** | Temperature-dependent cv for air, burnt gas, and fuel from OpenWAM's JANAF fits; mixture R and γ |
| **Friction** | Chen-Flynn FMEP as a function of peak pressure and mean piston speed |
| **Performance** | IMEP from ∫p dV; PMEP from the gas-exchange loop; BMEP = IMEP − FMEP; torque from BMEP |
| **Volumetric efficiency** | Trapped air at intake-valve closure divided by intake density × displacement |
| **Boost** | Compressor temperature rise with intercooler effectiveness; exhaust backpressure rises with boost |

**References:**
- OpenWAM, CMT-Motores Térmicos, Universitat Politècnica de València — <https://github.com/CMT-UPV/OpenWAM>
- Heywood, J.B. — *Internal Combustion Engine Fundamentals* (1988)
- Woschni, G. — *A Universally Applicable Equation for the Instantaneous Heat Transfer Coefficient in the Internal Combustion Engine* (SAE 670931)
- Chen, S.K. and Flynn, P.F. — *Development of a Single Cylinder Compression Ignition Research Engine* (SAE 650733)
- Taylor, C.F. — *The Internal Combustion Engine in Theory and Practice* (1985)
- Pulkrabek, W.W. — *Engineering Fundamentals of the Internal Combustion Engine* (2004)

**Limits:** The model uses plenum boundary conditions, not a full 1D pipe solution, so intake and exhaust tuning effects are not resolved. A mild low-speed intake-flow correction stands in for the missing intake-wave tuning. Wall temperatures and discharge coefficients are fixed representative values, and knock is not modelled. Use the result as an engineering estimate, not a replacement for a measured dyno sheet.

---

## Tech stack

- **React + Vite** — UI and build tooling
- **TypeScript** — fully typed physics engine and components
- **Tailwind CSS v4** — styling
- **Lucide React** — consistent icon set
- **Motion** — page and panel animations
- **HTML Canvas** — animated torque/HP graph

100% client-side. No backend, no database, no external APIs.

---

## Running locally

Requires [Node.js 24+](https://nodejs.org) and [pnpm 10+](https://pnpm.io).

```bash
pnpm install
pnpm dev            # dev server on http://localhost:3000
pnpm build          # typecheck + production build into dist/
pnpm preview        # serve the production build
pnpm typecheck      # types only
```

`PORT` and `BASE_PATH` are optional environment variables; they default to `3000` and `/`. The site uses a custom domain and is served from the domain root, so leave `BASE_PATH` unset.

---

## Deploying to GitHub Pages

The repo includes a GitHub Actions workflow that builds and deploys automatically on every push to `main`.

### What the workflow does

1. Installs pnpm + Node.js 24 on Ubuntu.
2. Runs `pnpm run build` with the default base path (`/`), because the site is served from the root of its custom domain.
3. Uploads `dist/` to GitHub Pages via the official `actions/deploy-pages` action.

Enable **Settings → Pages → Source: GitHub Actions** once. After that, every push to `main` deploys automatically to the configured custom domain.

---

## Project structure

```
DynoGo/
├── src/
│   ├── lib/
│   │   ├── engine/            # Physics engine, split by job
│   │   │   ├── index.ts       # Public entry point
│   │   │   ├── cycle.ts       # 720° cylinder cycle
│   │   │   ├── simulation.ts  # Point and sweep drivers
│   │   │   ├── thermo.ts      # Gas properties and boost
│   │   │   ├── geometry.ts    # Slider-crank geometry
│   │   │   ├── valves.ts      # Valve timing and flow
│   │   │   ├── combustion.ts  # Wiebe heat release
│   │   │   ├── heatTransfer.ts # Woschni heat transfer
│   │   │   ├── friction.ts    # Chen-Flynn friction
│   │   │   └── ...            # Fuels, constants, types, units
│   │   └── motion.ts          # Animation presets
│   ├── components/
│   │   ├── DynoGraph.tsx      # Canvas-based HP/Torque graph
│   │   ├── EngineControls.tsx # All input sliders and selectors
│   │   ├── ResultsPanel.tsx   # Peak stats and live data
│   │   └── ui/                # The few shadcn/ui primitives in use
│   ├── pages/
│   │   └── DynoPage.tsx       # Main page layout
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── public/                    # Static assets
├── .github/workflows/deploy.yml
├── index.html
├── vite.config.ts
└── package.json
```

---

## License

MIT
