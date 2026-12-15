import {
  type CSSProperties,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useState,
} from "react";
import { motion } from "motion/react";
import {
  ChevronDown,
  Cog,
  Engine,
  Flame,
  Fuel,
  Gauge,
  Wind,
  type LucideIcon,
} from "lucide-react";
import type { EngineParams, FuelType } from "@/lib/engine";
import {
  FUEL_PROPERTIES,
  boostDensityRatio,
  boreStrokeToDisplacement,
  ciToLiters,
  manifoldTempF,
} from "@/lib/engine";
import { fadeUp, stagger } from "@/lib/motion";

interface EngineControlsProps {
  params: EngineParams;
  onChange: (p: EngineParams) => void;
}

/* ───────────────────────── primitives ───────────────────────── */

function Section({
  title,
  icon: Icon,
  hint,
  children,
}: {
  title: string;
  icon: LucideIcon;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <motion.section
      variants={fadeUp}
      className="rounded-xl border border-card-border bg-card/70 p-4"
    >
      <div className="mb-4 flex items-center gap-2">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
          <Icon size={13} strokeWidth={2.2} />
        </span>
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          {title}
        </h2>
        {hint ? (
          <span className="ml-auto font-mono text-[10.5px] tabular-nums text-muted-foreground/80">
            {hint}
          </span>
        ) : null}
      </div>
      <div className="space-y-4">{children}</div>
    </motion.section>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  unit,
  decimals = 0,
  displayMultiplier = 1,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  decimals?: number;
  displayMultiplier?: number;
  onChange: (v: number) => void;
}) {
  const [draft, setDraft] = useState(String(value * displayMultiplier));
  const pct = max === min ? 0 : ((value - min) / (max - min)) * 100;

  // Keep the field in sync when the slider (or a preset) changes the value.
  useEffect(() => {
    setDraft(String(value * displayMultiplier));
  }, [value, displayMultiplier]);

  // Apply only complete, in-range values so typing "4500" isn't clamped at "4".
  const commit = (raw: string) => {
    const parsed = parseFloat(raw) / displayMultiplier;
    if (Number.isNaN(parsed) || parsed < min || parsed > max) return;
    if (parsed !== value) onChange(parsed);
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-foreground/80">{label}</span>
        <div className="flex items-center gap-1 rounded-lg border border-border/80 bg-secondary/60 px-2 py-1 transition-colors focus-within:border-primary/60 focus-within:bg-secondary">
          <input
            type="number"
            value={draft}
            min={min * displayMultiplier}
            max={max * displayMultiplier}
            step={step * displayMultiplier}
            onChange={(e) => {
              setDraft(e.target.value);
              commit(e.target.value);
            }}
            onBlur={() => setDraft(String(value * displayMultiplier))}
            className="w-14 bg-transparent text-right font-mono text-[11.5px] font-semibold tabular-nums text-foreground outline-none"
          />
          <span className="text-[10px] text-muted-foreground">{unit}</span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{ "--fill": `${pct}%` } as CSSProperties}
        className="mt-1.5"
        aria-label={label}
      />
      <div className="mt-0.5 flex justify-between font-mono text-[10px] tabular-nums text-muted-foreground/60">
        <span>
          {(min * displayMultiplier).toFixed(decimals)}
          {unit}
        </span>
        <span>
          {(max * displayMultiplier).toFixed(decimals)}
          {unit}
        </span>
      </div>
    </div>
  );
}

function Choice<T extends string | number>({
  options,
  value,
  onSelect,
  columns = "grid-cols-4",
}: {
  options: { label: string; value: T }[];
  value: T;
  onSelect: (v: T) => void;
  columns?: string;
}) {
  return (
    <div className={`grid gap-1.5 ${columns}`}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            onClick={() => onSelect(o.value)}
            className={`rounded-lg border px-1.5 py-1.5 text-[11.5px] font-medium transition-colors ${
              active
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border/70 bg-secondary/40 text-muted-foreground hover:border-border hover:bg-accent hover:text-foreground"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function Readout({
  label,
  value,
  unit,
}: {
  label: string;
  value: string;
  unit: string;
}) {
  return (
    <div className="rounded-lg border border-border/60 bg-secondary/40 px-2.5 py-2">
      <div className="font-mono text-[13px] font-semibold leading-none tabular-nums text-foreground">
        {value}
        <span className="ml-1 text-[10px] font-normal text-muted-foreground">
          {unit}
        </span>
      </div>
      <div className="mt-1.5 text-[10px] uppercase tracking-wide text-muted-foreground/80">
        {label}
      </div>
    </div>
  );
}

/* ───────────────────────── panel ───────────────────────── */

export default function EngineControls({ params, onChange }: EngineControlsProps) {
  const fuelId = useId();

  const set = useCallback(
    <K extends keyof EngineParams>(key: K, value: EngineParams[K]) => {
      onChange({ ...params, [key]: value });
    },
    [params, onChange]
  );

  const setBoreStroke = useCallback(
    (bore: number, stroke: number) => {
      onChange({
        ...params,
        bore_in: bore,
        stroke_in: stroke,
        displacement_ci: boreStrokeToDisplacement(bore, stroke, params.cylinders),
      });
    },
    [params, onChange]
  );

  const setCylinders = useCallback(
    (cyl: number) => {
      onChange({
        ...params,
        cylinders: cyl,
        displacement_ci: boreStrokeToDisplacement(
          params.bore_in,
          params.stroke_in,
          cyl
        ),
      });
    },
    [params, onChange]
  );

  // Switching fuel can leave the current AFR outside the new fuel's window:
  // 12.8:1 is sensible for gasoline but impossible for diesel, and 22:1 is
  // useless for E85. Fall back to the new fuel's default mixture instead of
  // silently pinning the slider to an edge.
  const setFuel = useCallback(
    (fuelType: FuelType) => {
      const next = FUEL_PROPERTIES[fuelType];
      const afr =
        params.afr < next.afr_min || params.afr > next.afr_max
          ? next.afr_default
          : params.afr;
      onChange({
        ...params,
        fuel_type: fuelType,
        afr,
        spark_advance: fuelType === "diesel" ? 8 : 18,
      });
    },
    [params, onChange]
  );

  const fuel = FUEL_PROPERTIES[params.fuel_type];
  const lambda = params.afr / fuel.stoich_afr;
  const afrSpan = fuel.afr_max - fuel.afr_min;
  const afrPct = Math.min(
    100,
    Math.max(0, ((params.afr - fuel.afr_min) / afrSpan) * 100)
  );
  const stoichPct = ((fuel.stoich_afr - fuel.afr_min) / afrSpan) * 100;
  // Diesel's stoichiometry (14.5:1) lies outside its lean-only window, so there
  // is no truthful place to put a stoich marker on the bar.
  const stoichInRange = stoichPct >= 0 && stoichPct <= 100;

  const mixture =
    lambda < 0.96
      ? { label: "Rich", tone: "text-tq" }
      : lambda > 1.04
        ? { label: "Lean", tone: "text-amber-300" }
        : { label: "Stoichiometric", tone: "text-emerald-400" };

  const density = boostDensityRatio(
    params.boost_psi,
    params.intercooler_efficiency
  );

  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="show"
      className="flex flex-col gap-3"
    >
      {/* ── Geometry ── */}
      <Section
        title="Engine geometry"
        icon={Engine}
        hint={`${Math.round(params.displacement_ci)} cu in`}
      >
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-foreground/80">
              Displacement
            </div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="font-mono text-[26px] font-semibold leading-none tracking-tight tabular-nums text-foreground">
                {Math.round(params.displacement_ci)}
              </span>
              <span className="whitespace-nowrap text-[10.5px] text-muted-foreground">
                cu in
              </span>
            </div>
            <div className="mt-1 font-mono text-[11px] tabular-nums text-muted-foreground/70">
              {ciToLiters(params.displacement_ci).toFixed(2)} L
            </div>
          </div>
          <div className="w-[48%]">
            <div className="mb-1.5 text-[10.5px] font-medium uppercase tracking-wider text-muted-foreground">
              Cylinders
            </div>
            <Choice
              options={[3, 4, 6, 8, 10, 12, 16].map((n) => ({
                label: String(n),
                value: n,
              }))}
              value={params.cylinders}
              onSelect={setCylinders}
              columns="grid-cols-4"
            />
          </div>
        </div>

        <Slider
          label="Bore"
          value={params.bore_in}
          min={2.5}
          max={5}
          step={0.01}
          unit="in"
          decimals={2}
          onChange={(v) => setBoreStroke(v, params.stroke_in)}
        />
        <Slider
          label="Stroke"
          value={params.stroke_in}
          min={2.5}
          max={5}
          step={0.01}
          unit="in"
          decimals={2}
          onChange={(v) => setBoreStroke(params.bore_in, v)}
        />
        <Slider
          label="Compression ratio"
          value={params.compression_ratio}
          min={7}
          max={17}
          step={0.1}
          unit=":1"
          decimals={1}
          onChange={(v) => set("compression_ratio", v)}
        />
      </Section>

      {/* ── Cam ── */}
      <Section
        title="Camshaft"
        icon={Cog}
        hint={`LSA ${params.lsa.toFixed(1)}°`}
      >
        <Slider
          label='Duration @ .050"'
          value={params.cam_duration}
          min={180}
          max={320}
          step={1}
          unit="°"
          onChange={(v) => set("cam_duration", v)}
        />

        <div className="space-y-1.5">
          <div className="text-[10.5px] font-medium uppercase tracking-wider text-muted-foreground">
            Profile
          </div>
          <Choice
            options={[
              { label: "Stock", value: 200 },
              { label: "Street", value: 220 },
              { label: "Perf.", value: 240 },
              { label: "Stage 2", value: 260 },
              { label: "Race", value: 280 },
              { label: "Full", value: 300 },
            ]}
            value={
              [200, 220, 240, 260, 280, 300].find(
                (d) => Math.abs(params.cam_duration - d) < 3
              ) ?? -1
            }
            onSelect={(v) => set("cam_duration", v)}
            columns="grid-cols-3"
          />
        </div>

        <Slider
          label="Lobe separation"
          value={params.lsa}
          min={105}
          max={120}
          step={0.5}
          unit="°"
          decimals={1}
          onChange={(v) => set("lsa", v)}
        />

        <div>
          <div className="mb-1.5 flex items-baseline justify-between">
            <span className="text-xs font-medium text-foreground/80">
              Port flow
            </span>
            <span className="font-mono text-[10.5px] tabular-nums text-muted-foreground">
              {Math.round(85 + params.ve_preset * 30)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={params.ve_preset}
            onChange={(e) => set("ve_preset", parseFloat(e.target.value))}
            style={
              { "--fill": `${params.ve_preset * 100}%` } as CSSProperties
            }
            aria-label="Port flow"
          />
          <div className="mt-0.5 flex justify-between text-[10px] text-muted-foreground/60">
            <span>Restrictive</span>
            <span>Optimized</span>
          </div>
        </div>
      </Section>

      {/* ── Combustion ── */}
      <Section
        title="Combustion"
        icon={Flame}
        hint={
          fuel.ignition === "compression"
            ? "Compression ignition"
            : "Spark ignition"
        }
      >
        <Slider
          label={
            fuel.ignition === "compression"
              ? "Injection timing"
              : "Spark advance"
          }
          value={params.spark_advance}
          min={0}
          max={45}
          step={1}
          unit="° BTDC"
          onChange={(v) => set("spark_advance", v)}
        />
        <p className="text-[10.5px] leading-relaxed text-muted-foreground/70">
          {fuel.ignition === "compression"
            ? "Advance injection for more mixing time. Too much advance raises peak pressure and smoke."
            : "Advance spark for more complete burn. Too much advance raises peak pressure and knock risk."}
        </p>
      </Section>

      {/* ── Fuel ── */}
      <Section
        title="Fuel & mixture"
        icon={Fuel}
        hint={`λ ${lambda.toFixed(2)}`}
      >
        <div className="space-y-1.5">
          <label
            htmlFor={fuelId}
            className="block text-[10.5px] font-medium uppercase tracking-wider text-muted-foreground"
          >
            Fuel
          </label>
          <div className="relative">
            <select
              id={fuelId}
              value={params.fuel_type}
              onChange={(e) => setFuel(e.target.value as FuelType)}
              aria-label="Fuel type"
            >
              {Object.entries(FUEL_PROPERTIES).map(([key, f]) => (
                <option key={key} value={key}>
                  {f.label}
                </option>
              ))}
            </select>
            <ChevronDown
              size={14}
              className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
          </div>
        </div>

        <Slider
          label="Air-fuel ratio"
          value={params.afr}
          min={fuel.afr_min}
          max={fuel.afr_max}
          step={0.1}
          unit=":1"
          decimals={1}
          onChange={(v) => set("afr", v)}
        />

        <div className="rounded-xl border border-border/60 bg-secondary/30 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[10.5px] font-medium uppercase tracking-wider text-muted-foreground">
              Mixture
            </span>
            <span className={`text-[11px] font-semibold ${mixture.tone}`}>
              {mixture.label}
            </span>
          </div>
          <div className="relative h-1.5 rounded-full bg-secondary">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-tq via-emerald-400 to-amber-300 opacity-70"
              style={{ width: `${afrPct}%` }}
            />
            {/* stoichiometric reference for this fuel */}
            {stoichInRange ? (
              <div
                className="absolute -top-1 h-3.5 w-px -translate-x-1/2 bg-foreground/30"
                style={{ left: `${stoichPct}%` }}
              />
            ) : null}
            <div
              className="absolute top-1/2 h-3 w-[2px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground"
              style={{ left: `${afrPct}%` }}
            />
          </div>
          <div className="mt-1.5 flex justify-between font-mono text-[10px] tabular-nums text-muted-foreground/60">
            <span>{fuel.afr_min.toFixed(1)}</span>
            <span>{stoichInRange ? `stoich ${fuel.stoich_afr}` : "lean only"}</span>
            <span>{fuel.afr_max.toFixed(1)}</span>
          </div>
          <p className="mt-2 text-[10.5px] leading-relaxed text-muted-foreground/70">
            {fuel.ignition === "compression"
              ? `Diesel is compression ignition: it runs only lean of its ${fuel.stoich_afr}:1 stoichiometry, and power stops climbing at the smoke limit.`
              : "Spark ignition makes peak power near λ 0.85 — richer than that burns incompletely and loses power."}
          </p>
        </div>
      </Section>

      {/* ── Boost ── */}
      <Section
        title="Forced induction"
        icon={Wind}
        hint={
          params.boost_psi > 0
            ? `${density.toFixed(2)}× density`
            : "Naturally aspirated"
        }
      >
        <Slider
          label="Boost pressure"
          value={params.boost_psi}
          min={0}
          max={40}
          step={0.5}
          unit="psi"
          decimals={1}
          onChange={(v) => set("boost_psi", v)}
        />

        {params.boost_psi > 0 ? (
          <>
            <Slider
              label="Intercooler efficiency"
              value={params.intercooler_efficiency}
              min={0}
              max={1}
              step={0.01}
              unit="%"
              decimals={0}
              displayMultiplier={100}
              onChange={(v) => set("intercooler_efficiency", v)}
            />
            <div className="grid grid-cols-3 gap-1.5">
              <Readout
                label="Manifold"
                value={(14.696 + params.boost_psi).toFixed(1)}
                unit="psia"
              />
              <Readout
                label="Charge"
                value={manifoldTempF(
                  params.boost_psi,
                  params.intercooler_efficiency
                ).toFixed(0)}
                unit="°F"
              />
              <Readout label="Density" value={density.toFixed(2)} unit="×" />
            </div>
            <p className="text-[10.5px] leading-relaxed text-muted-foreground/70">
              A weaker intercooler leaves the charge hotter and less dense, so
              the same boost pressure makes less power.
            </p>
          </>
        ) : (
          <p className="text-[10.5px] leading-relaxed text-muted-foreground/70">
            Raise boost pressure to enable intercooler and charge-air readouts.
          </p>
        )}
      </Section>

      {/* ── RPM ── */}
      <Section title="Operating range" icon={Gauge}>
        <Slider
          label="Idle"
          value={params.idle_rpm}
          min={400}
          max={1500}
          step={50}
          unit="rpm"
          onChange={(v) => set("idle_rpm", Math.min(v, params.redline_rpm - 1000))}
        />
        <Slider
          label="Redline"
          value={params.redline_rpm}
          min={3000}
          max={10000}
          step={100}
          unit="rpm"
          onChange={(v) =>
            set("redline_rpm", Math.max(v, params.idle_rpm + 1000))
          }
        />
      </Section>
    </motion.div>
  );
}
