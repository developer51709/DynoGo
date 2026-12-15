import { motion } from "motion/react";
import { ArrowLeft, Gauge } from "lucide-react";
import { EASE_OUT } from "@/lib/motion";

export default function NotFound() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: EASE_OUT }}
        className="w-full max-w-sm rounded-2xl border border-card-border bg-card/70 p-7 text-center"
      >
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
          <Gauge size={20} strokeWidth={2.2} />
        </div>
        <div className="mt-4 font-mono text-3xl font-semibold tracking-tight text-foreground">
          404
        </div>
        <h1 className="mt-2 text-base font-semibold text-foreground">
          Page not found
        </h1>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">
          That route doesn&rsquo;t exist. Head back to the dyno to keep tuning.
        </p>
        <a
          href="./"
          className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
        >
          <ArrowLeft size={13} />
          Back to the dyno
        </a>
      </motion.div>
    </div>
  );
}
