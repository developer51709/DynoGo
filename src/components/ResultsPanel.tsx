import { motion } from "motion/react";
import {
  Activity,
  RotateCw,
  Timer,
  Wind,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { estimateZeroToSixtySeconds, hpToKw } from "@/lib/engine";
import type { DynoPoint, DynoResult } from "@/lib/engine";
import { fadeUp, stagger } from "@/lib/motion";

interface ResultsPanelProps {
  result: DynoResult;
  livePoint?: DynoPoint;
  highlightRpm: number;
}

function PeakCard({
  label,
  value,
  unit,
  sub,
  tone,
  icon: Icon,
}: {
  label: string;
  value: string;
  unit: string;
  sub: string;
  tone: "hp" | "tq";
  icon: LucideIcon;
}) {
  const accent = tone === "hp" ? "text-hp" : "text-tq";

  return (
    <motion.div
      variants={fadeUp}
      className="relative overflow-hidden rounded-xl border border-card-border bg-card/70 p-4"
    >
      <div className="flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
        <Icon size={12} strokeWidth={2.4} className={accent} />
        {label}
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span
          className={`font-mono text-[28px] font-semibold leading-none tracking-tight tabular-nums ${accent}`}
        >
          {value}
        </span>
        <span className="text-[11px] font-medium text-muted-foreground">
          {unit}
        </span>
      </div>
      <div className="mt-2.5 font-mono text-[10.5px] tabular-nums text-muted-foreground/80">
        {sub}
      </div>
    </motion.div>
  );
}

function Tile({
  label,
  value,
  unit,
  icon: Icon,
}: {
  label: string;
  value: string;
  unit: string;
  icon: LucideIcon;
}) {
  return (
    <div className="rounded-lg border border-border/60 bg-secondary/40 px-2.5 py-2.5 text-center">
      <div className="flex items-center justify-center gap-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        <Icon size={11} />
        {unit}
      </div>
      <div className="mt-1.5 font-mono text-[17px] font-semibold leading-none tabular-nums text-foreground">
        {value}
      </div>
      <div className="sr-only">{label}</div>
    </div>
  );
}

function Row({
  label,
  value,
  unit,
}: {
  label: string;
  value: string;
  unit: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="flex items-baseline gap-1.5">
        <span className="font-mono text-xs font-medium tabular-nums text-foreground">
          {value}
        </span>
        <span className="w-14 text-right text-[10px] text-muted-foreground/80">
          {unit}
        </span>
      </span>
    </div>
  );
}

export default function ResultsPanel({
  result,
  livePoint,
  highlightRpm,
}: ResultsPanelProps) {
  const pt =
    livePoint ?? result.points[Math.floor(result.points.length / 2)] ?? null;

  const zeroSixty = estimateZeroToSixtySeconds(result.peak_hp);

  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="show"
      className="flex flex-col gap-3"
    >
      <div className="grid grid-cols-2 gap-3">
        <PeakCard
          label="Peak power"
          value={Math.round(result.peak_hp).toString()}
          unit="hp"
          sub={`@ ${result.peak_hp_rpm.toLocaleString()} rpm`}
          tone="hp"
          icon={Zap}
        />
        <PeakCard
          label="Peak torque"
          value={Math.round(result.peak_torque).toString()}
          unit="lb·ft"
          sub={`@ ${result.peak_torque_rpm.toLocaleString()} rpm`}
          tone="tq"
          icon={RotateCw}
        />
      </div>

      <motion.div
        variants={fadeUp}
        className="rounded-xl border border-card-border bg-card/70 p-4"
      >
        <div className="mb-3 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          Estimates
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Tile
            label="Estimated zero to sixty"
            value={zeroSixty != null ? zeroSixty.toFixed(1) : "—"}
            unit="0–60 s"
            icon={Timer}
          />
          <Tile
            label="Peak power in kilowatts"
            value={Math.round(hpToKw(result.peak_hp)).toString()}
            unit="kW"
            icon={Zap}
          />
          <Tile
            label="Peak airflow"
            value={Math.round(result.peak_cfm).toString()}
            unit="CFM"
            icon={Wind}
          />
        </div>
        <p className="mt-3 text-[10.5px] leading-relaxed text-muted-foreground/70">
          0–60 assumes a 1,600 kg reference car; a dyno measures engine output,
          not vehicle acceleration.
        </p>
      </motion.div>

      <motion.div
        variants={fadeUp}
        className="rounded-xl border border-card-border bg-card/70 px-4 py-3"
      >
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            <Activity size={12} />
            Live data
          </span>
          <span className="rounded-md border border-border/70 bg-secondary/50 px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-foreground">
            {highlightRpm.toLocaleString()}
            <span className="ml-1 text-[9.5px] font-normal text-muted-foreground">
              rpm
            </span>
          </span>
        </div>

        {pt ? (
          <div className="divide-y divide-border/40">
            <Row
              label="Horsepower"
              value={Math.round(pt.hp).toString()}
              unit="hp"
            />
            <Row
              label="Torque"
              value={Math.round(pt.torque_lbft).toString()}
              unit="lb·ft"
            />
            <Row
              label="Volumetric efficiency"
              value={(pt.ve * 100).toFixed(1)}
              unit="%"
            />
            <Row label="Airflow" value={pt.cfm.toFixed(0)} unit="CFM" />
            <Row
              label="Mass air flow"
              value={(pt.maf_lbmin * 60).toFixed(0)}
              unit="lb/hr"
            />
            <Row
              label="Fuel flow"
              value={(pt.fuel_flow_lbmin * 60).toFixed(1)}
              unit="lb/hr"
            />
            <Row
              label="Indicated efficiency"
              value={(pt.thermal_efficiency * 100).toFixed(1)}
              unit="%"
            />
            <Row label="IMEP" value={pt.imep_bar.toFixed(1)} unit="bar" />
            <Row label="PMEP" value={pt.pmep_bar.toFixed(2)} unit="bar" />
            <Row label="FMEP" value={pt.fmep_bar.toFixed(2)} unit="bar" />
            <Row
              label="Peak pressure"
              value={pt.peak_pressure_bar.toFixed(1)}
              unit="bar"
            />
            <Row
              label="Peak temperature"
              value={pt.peak_temp_k.toFixed(0)}
              unit="K"
            />
            <Row
              label="CA50"
              value={pt.ca50 == null ? "—" : pt.ca50.toFixed(1)}
              unit="° ATDC"
            />
            <Row label="Friction" value={pt.fhp.toFixed(1)} unit="hp" />
            <Row
              label="BSFC"
              value={pt.bsfc > 90 ? "—" : pt.bsfc.toFixed(3)}
              unit="lb/hp·hr"
            />
          </div>
        ) : (
          <p className="py-6 text-center text-xs text-muted-foreground">
            No data at this RPM.
          </p>
        )}
      </motion.div>
    </motion.div>
  );
}
