import React, { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { MethodBadge } from "../ui/primitives";
import type { Level, LogLine, PacketState } from "./useSim";


/* -------------------------------------------------------------------------- */
/* Stage + nodes + packets                                                     */
/* -------------------------------------------------------------------------- */

export const Stage: React.FC<{
  children: React.ReactNode;
  packets: PacketState[];
  onLanded: (id: number) => void;
  height?: string;
  label: string;
}> = ({ children, packets, onLanded, height = "h-[340px]", label }) => (
  <div
    className={`relative ${height} min-w-[560px] overflow-hidden rounded-xl border border-line bg-bg/70`}
    role="img"
    aria-label={label}
  >
    <div className="blueprint pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
    {children}
    {packets.map((p) => (
      <motion.span
        key={p.id}
        aria-hidden="true"
        className={`pointer-events-none absolute z-30 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ${p.tone} shadow-[0_0_14px_currentColor]`}
        initial={{ left: `${p.from[0]}%`, top: `${p.from[1]}%`, scale: 0.6 }}
        animate={{ left: `${p.to[0]}%`, top: `${p.to[1]}%`, scale: 1 }}
        transition={{ duration: p.duration, ease: [0.45, 0, 0.2, 1] }}
        onAnimationComplete={() => onLanded(p.id)}
      />
    ))}
  </div>
);

export const StageNode: React.FC<{
  x: number;
  y: number;
  label: string;
  sub?: string;
  icon?: LucideIcon;
  active?: boolean;
  tone?: "accent" | "err" | "ok" | "async" | "mutation" | "info";
  badge?: React.ReactNode;
}> = ({ x, y, label, sub, icon: Icon, active, tone = "accent", badge }) => {
  const ring = {
    accent: "border-accent shadow-[0_0_0_4px_rgb(183_209_141/0.12)]",
    err: "border-err shadow-[0_0_0_4px_rgb(238_133_118/0.15)]",
    ok: "border-ok shadow-[0_0_0_4px_rgb(134_217_138/0.15)]",
    async: "border-async shadow-[0_0_0_4px_rgb(179_166_236/0.15)]",
    mutation: "border-mutation shadow-[0_0_0_4px_rgb(221_170_127/0.15)]",
    info: "border-info shadow-[0_0_0_4px_rgb(143_191_232/0.15)]",
  }[tone];
  return (
    <div
      className={`absolute z-20 w-[118px] -translate-x-1/2 -translate-y-1/2 rounded-xl border bg-surface-2 px-3 py-2.5 text-center transition-all duration-300 ${
        active ? ring : "border-line-strong"
      }`}
      style={{ left: `${x}%`, top: `${y}%` }}
    >
      {Icon && <Icon size={16} className={`mx-auto mb-1 ${active ? "text-ink" : "text-ink-3"}`} aria-hidden="true" />}
      <div className="font-mono text-[11px] font-semibold uppercase tracking-wide text-ink">{label}</div>
      {sub && <div className="mt-0.5 font-mono text-[10px] text-ink-3">{sub}</div>}
      {badge && <div className="mt-1.5">{badge}</div>}
    </div>
  );
};

/** Static connector line between two stage points (percentages). */
export const Wire: React.FC<{ from: [number, number]; to: [number, number]; dashed?: boolean }> = ({ from, to, dashed }) => (
  <svg className="pointer-events-none absolute inset-0 z-10 h-full w-full" preserveAspectRatio="none" aria-hidden="true">
    <line
      x1={`${from[0]}%`}
      y1={`${from[1]}%`}
      x2={`${to[0]}%`}
      y2={`${to[1]}%`}
      stroke="var(--color-line-strong)"
      strokeWidth="1.5"
      strokeDasharray={dashed ? "4 4" : undefined}
    />
  </svg>
);

/* -------------------------------------------------------------------------- */
/* Log stream                                                                  */
/* -------------------------------------------------------------------------- */

const levelColor: Record<Level, string> = {
  INFO: "text-info",
  OK: "text-ok",
  WARN: "text-warn",
  ERROR: "text-err",
};

export const LogStream: React.FC<{ logs: LogLine[]; empty: string; className?: string }> = ({ logs, empty, className = "h-44" }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Scroll the log box itself — never the page.
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [logs]);
  return (
    <div
      ref={ref}
      className={`${className} overflow-y-auto rounded-xl border border-line bg-bg/80 p-3 font-mono text-[12px] leading-relaxed`}
      role="log"
      aria-live="polite"
      aria-label="Simulation log"
    >
      {logs.length === 0 ? (
        <p className="text-ink-3">{empty}</p>
      ) : (
        logs.map((l) => (
          <div key={l.id} className="flex gap-3">
            <span className="shrink-0 text-ink-3">{l.ts}</span>
            <span className={`w-11 shrink-0 font-semibold ${levelColor[l.level]}`}>{l.level}</span>
            <span className="text-ink-2">{l.msg}</span>
          </div>
        ))
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Section layout                                                              */
/* -------------------------------------------------------------------------- */

export const SimSection: React.FC<{
  id: string;
  path: string;
  title: string;
  lede: string;
  controls: React.ReactNode;
  stats?: React.ReactNode;
  stage: React.ReactNode;
  logs: React.ReactNode;
  translation: string;
}> = ({ id, path, title, lede, controls, stats, stage, logs, translation }) => (
  <section id={id} aria-labelledby={`${id}-title`} className="border-t border-line py-20 md:py-28">
    <div className="mb-10 max-w-3xl">
      <div className="mb-4 flex items-center gap-2 font-mono text-xs">
        <MethodBadge method="SIM" />
        <span className="text-ink-2">{path}</span>
      </div>
      <h2 id={`${id}-title`} className="font-display text-3xl font-semibold tracking-[-0.005em] text-ink md:text-[2.6rem]">
        {title}
      </h2>
      <p className="mt-4 text-[17px] leading-relaxed text-ink-2">{lede}</p>
    </div>

    <div className="panel corners overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-line bg-surface/60 px-4 py-3 md:px-6">{controls}</div>
      <div className="p-4 md:p-6">
        <div className="-mx-1 overflow-x-auto px-1">{stage}</div>
        {stats && <div className="mt-4">{stats}</div>}
        <div className="mt-4">{logs}</div>
      </div>
    </div>

    <p className="mt-6 max-w-3xl text-[15px] leading-relaxed text-ink-3">
      <span className="font-mono text-xs uppercase tracking-wider text-accent">In plain English · </span>
      {translation}
    </p>
  </section>
);

export const StatGrid: React.FC<{ items: { label: string; value: React.ReactNode; tone?: string }[] }> = ({ items }) => (
  <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-4">
    {items.map((s) => (
      <div key={s.label} className="bg-surface-2 px-4 py-3">
        <dt className="font-mono text-[10.5px] uppercase tracking-wider text-ink-3">{s.label}</dt>
        <dd className={`mt-1 font-mono text-lg font-semibold ${s.tone ?? "text-ink"}`}>{s.value}</dd>
      </div>
    ))}
  </dl>
);
