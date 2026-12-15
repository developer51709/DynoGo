import {
  type CSSProperties,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ChartLine,
  Gauge,
  RotateCcw,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";
import { DEFAULT_PARAMS, runDyno } from "@/lib/engine";
import type { DynoPoint, DynoResult, EngineParams } from "@/lib/engine";
import { EASE_OUT, stagger } from "@/lib/motion";
import DynoGraph from "@/components/DynoGraph";
import EngineControls from "@/components/EngineControls";
import ResultsPanel from "@/components/ResultsPanel";

type Tab = "controls" | "analysis";

const TABS: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: "controls", label: "Controls", icon: SlidersHorizontal },
  { id: "analysis", label: "Analysis", icon: ChartLine },
];

function PeakStat({
  label,
  value,
  unit,
  tone,
  large = false,
}: {
  label: string;
  value: string;
  unit: string;
  tone: "hp" | "tq" | "muted";
  large?: boolean;
}) {
  const color =
    tone === "hp"
      ? "text-hp"
      : tone === "tq"
        ? "text-tq"
        : "text-foreground";

  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
        {label}
      </span>
      <span className="flex items-baseline gap-1">
        <span
          className={`font-mono font-semibold leading-none tabular-nums tracking-tight ${color} ${
            large ? "text-xl" : "text-base"
          }`}
        >
          {value}
        </span>
        <span className="text-[10px] text-muted-foreground">{unit}</span>
      </span>
    </div>
  );
}

function PeakRow({
  result,
  large = false,
}: {
  result: DynoResult;
  large?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 sm:gap-6">
      <PeakStat
        label="Peak hp"
        value={Math.round(result.peak_hp).toString()}
        unit="hp"
        tone="hp"
        large={large}
      />
      <span className="h-8 w-px bg-border/70" />
      <PeakStat
        label="Peak torque"
        value={Math.round(result.peak_torque).toString()}
        unit="lb·ft"
        tone="tq"
        large={large}
      />
      <span className="hidden h-8 w-px bg-border/70 sm:block" />
      <div className="hidden sm:block">
        <PeakStat
          label="Airflow"
          value={Math.round(result.peak_cfm).toString()}
          unit="CFM"
          tone="muted"
          large={large}
        />
      </div>
    </div>
  );
}

function Scrubber({
  idle,
  redline,
  value,
  onChange,
  point,
}: {
  idle: number;
  redline: number;
  value: number;
  onChange: (rpm: number) => void;
  point?: DynoPoint;
}) {
  const pct =
    redline === idle ? 0 : ((value - idle) / (redline - idle)) * 100;

  return (
    <div className="flex items-center gap-3 px-4 py-2.5">
      <span className="flex w-[76px] shrink-0 items-baseline gap-1 font-mono text-xs font-semibold tabular-nums text-foreground">
        {value.toLocaleString()}
        <span className="text-[10px] font-normal text-muted-foreground">rpm</span>
      </span>
      <input
        type="range"
        min={idle}
        max={redline}
        step={50}
        value={value}
        onChange={(e) => onChange(parseInt(e.target.value, 10))}
        style={{ "--fill": `${pct}%` } as CSSProperties}
        className="min-w-0 flex-1"
        aria-label="Scrub RPM"
      />
      {point ? (
        <div className="flex shrink-0 items-center gap-2.5 font-mono text-[11px] tabular-nums">
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-hp" />
            <span className="text-hp">{Math.round(point.hp)}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-tq" />
            <span className="text-tq">{Math.round(point.torque_lbft)}</span>
          </span>
        </div>
      ) : null}
    </div>
  );
}

export default function DynoPage() {
  const [params, setParams] = useState<EngineParams>(DEFAULT_PARAMS);
  const [highlightRpm, setHighlightRpm] = useState(3500);
  const [tab, setTab] = useState<Tab>("controls");

  const result = useMemo(() => runDyno(params), [params]);

  const livePoint = useMemo<DynoPoint | undefined>(() => {
    if (!result.points.length) return undefined;
    return result.points.reduce((a, b) =>
      Math.abs(a.rpm - highlightRpm) < Math.abs(b.rpm - highlightRpm) ? a : b
    );
  }, [result, highlightRpm]);

  const handleReset = useCallback(() => {
    setParams(DEFAULT_PARAMS);
    setHighlightRpm(3500);
  }, []);

  useEffect(() => {
    if (highlightRpm > params.redline_rpm) setHighlightRpm(params.redline_rpm);
    if (highlightRpm < params.idle_rpm) setHighlightRpm(params.idle_rpm);
  }, [params.idle_rpm, params.redline_rpm, highlightRpm]);

  return (
    <div className="relative flex h-[100dvh] flex-col overflow-hidden bg-background">
      {/* ── Header ── */}
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE_OUT }}
        className="z-10 flex h-14 shrink-0 items-center gap-3 border-b border-border/70 bg-background/80 px-3 backdrop-blur-md sm:px-5"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
            <Gauge size={18} strokeWidth={2.2} />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold tracking-tight text-foreground">
              DynoGo
            </div>
            <div className="hidden text-[10.5px] text-muted-foreground sm:block">
              Engine dyno simulator
            </div>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={handleReset}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border/80 bg-secondary/50 px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-border hover:bg-accent hover:text-foreground"
            title="Reset to defaults"
          >
            <RotateCcw size={13} />
            <span className="hidden sm:inline">Reset</span>
          </motion.button>
        </div>
      </motion.header>

      {/* ── Mobile / tablet ── */}
      <div className="flex min-h-0 flex-1 flex-col lg:hidden">
        <div className="shrink-0 border-b border-border/60 bg-card/30 px-4 py-2.5">
          <PeakRow result={result} />
        </div>

        <div className="h-[33dvh] min-h-[200px] shrink-0 px-3 pt-3">
          <div className="h-full overflow-hidden rounded-xl border border-card-border bg-card/70">
            <DynoGraph result={result} highlightRpm={highlightRpm} />
          </div>
        </div>

        <div className="mt-3 shrink-0 border-y border-border/60 bg-card/30">
          <Scrubber
            idle={params.idle_rpm}
            redline={params.redline_rpm}
            value={highlightRpm}
            onChange={setHighlightRpm}
            point={livePoint}
          />
        </div>

        <div className="flex shrink-0 gap-1 border-b border-border/60 px-3 py-2">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`relative flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition-colors ${
                  active
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="mobile-tab-pill"
                    className="absolute inset-0 rounded-lg border border-border/70 bg-secondary"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                ) : null}
                <Icon size={14} className="relative z-10" />
                <span className="relative z-10">{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3.5">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
            >
              {tab === "controls" ? (
                <EngineControls params={params} onChange={setParams} />
              ) : (
                <ResultsPanel
                  result={result}
                  livePoint={livePoint}
                  highlightRpm={highlightRpm}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* ── Desktop ── */}
      <motion.div
        variants={stagger}
        initial="hidden"
        animate="show"
        className="hidden min-h-0 flex-1 lg:flex"
      >
        <aside className="w-[300px] shrink-0 overflow-y-auto border-r border-border/60 px-4 py-4 xl:w-[336px]">
          <EngineControls params={params} onChange={setParams} />
        </aside>

        <main className="flex min-w-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 p-4">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.05 }}
              className="h-full overflow-hidden rounded-2xl border border-card-border bg-card/60"
            >
              <DynoGraph result={result} highlightRpm={highlightRpm} />
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: EASE_OUT, delay: 0.12 }}
            className="shrink-0 border-t border-border/60 bg-card/30"
          >
            <div className="flex items-center justify-between px-4 pt-3">
              <PeakRow result={result} large />
            </div>
            <Scrubber
              idle={params.idle_rpm}
              redline={params.redline_rpm}
              value={highlightRpm}
              onChange={setHighlightRpm}
              point={livePoint}
            />
          </motion.div>
        </main>

        <aside className="w-[324px] shrink-0 overflow-y-auto border-l border-border/60 px-4 py-4 xl:w-[364px]">
          <ResultsPanel
            result={result}
            livePoint={livePoint}
            highlightRpm={highlightRpm}
          />
        </aside>
      </motion.div>
    </div>
  );
}
