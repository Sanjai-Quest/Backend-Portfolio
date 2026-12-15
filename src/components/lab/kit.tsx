import React, { useEffect, useRef } from "react";
import type { LucideIcon } from "lucide-react";
import type { Level, LogLine, PacketState } from "./useSim";

/* -------------------------------------------------------------------------- */
/* Packets — animated with WAAPI on transform only (compositor thread).        */
/* The wrapper fills the stage, so translate(x%, y%) is relative to the stage. */
/* -------------------------------------------------------------------------- */

const Packet: React.FC<{ packet: PacketState; onLanded: (id: number) => void }> = ({ packet: p, onLanded }) => {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const anim = el.animate(
      [{ transform: `translate(${p.from[0]}%, ${p.from[1]}%)` }, { transform: `translate(${p.to[0]}%, ${p.to[1]}%)` }],
      { duration: p.duration * 1000, easing: "cubic-bezier(0.45, 0, 0.2, 1)", fill: "forwards" },
    );
    anim.onfinish = () => onLanded(p.id);
    return () => anim.cancel();
  }, [p, onLanded]);

  return (
    <span
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-30 will-change-transform"
      style={{ transform: `translate(${p.from[0]}%, ${p.from[1]}%)` }}
    >
      <span className={`absolute left-0 top-0 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ${p.tone}`}>
        <span className="absolute -inset-1.5 rounded-full bg-current opacity-25" />
      </span>
    </span>
  );
};

/* -------------------------------------------------------------------------- */
/* Stage + nodes + wires                                                       */
/* -------------------------------------------------------------------------- */

export const Stage: React.FC<{
  children: React.ReactNode;
  packets: PacketState[];
  onLanded: (id: number) => void;
  height?: string;
  minWidth?: string;
  label: string;
}> = ({ children, packets, onLanded, height = "h-[340px]", minWidth = "min-w-[620px]", label }) => (
  <div className={`relative ${height} ${minWidth} overflow-hidden rounded-xl border border-line bg-bg/70`} role="img" aria-label={label}>
    <div className="blueprint pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />
    {children}
    {packets.map((p) => (
      <Packet key={p.id} packet={p} onLanded={onLanded} />
    ))}
  </div>
);

export type Tone = "accent" | "err" | "ok" | "async" | "mutation" | "info" | "warn";

const RING: Record<Tone, string> = {
  accent: "border-accent shadow-[0_0_0_4px_rgb(183_209_141/0.12)]",
  err: "border-err shadow-[0_0_0_4px_rgb(238_133_118/0.15)]",
  ok: "border-ok shadow-[0_0_0_4px_rgb(134_217_138/0.15)]",
  async: "border-async shadow-[0_0_0_4px_rgb(179_166_236/0.15)]",
  mutation: "border-mutation shadow-[0_0_0_4px_rgb(221_170_127/0.15)]",
  info: "border-info shadow-[0_0_0_4px_rgb(143_191_232/0.15)]",
  warn: "border-warn shadow-[0_0_0_4px_rgb(227_184_96/0.15)]",
};

export const StageNode: React.FC<{
  x: number;
  y: number;
  label: string;
  sub?: string;
  icon?: LucideIcon;
  active?: boolean;
  tone?: Tone;
  badge?: React.ReactNode;
  width?: string;
}> = ({ x, y, label, sub, icon: Icon, active, tone = "accent", badge, width = "w-[112px]" }) => (
  <div
    className={`absolute z-20 ${width} -translate-x-1/2 -translate-y-1/2 rounded-xl border bg-surface-2 px-2.5 py-2 text-center transition-[border-color,box-shadow] duration-300 ${
      active ? RING[tone] : "border-line-strong"
    }`}
    style={{ left: `${x}%`, top: `${y}%` }}
  >
    {Icon && <Icon size={15} className={`mx-auto mb-1 transition-colors ${active ? "text-ink" : "text-ink-3"}`} aria-hidden="true" />}
    <div className="font-mono text-[10.5px] font-semibold uppercase tracking-wide text-ink">{label}</div>
    {sub && <div className="mt-0.5 truncate font-mono text-[9.5px] text-ink-3">{sub}</div>}
    {badge && <div className="mt-1">{badge}</div>}
  </div>
);

/** Connector between two stage points (percentages). `elbow` routes it orthogonally. */
export const Wire: React.FC<{ from: [number, number]; to: [number, number]; dashed?: boolean; elbow?: "h" | "v"; lit?: boolean }> = ({
  from,
  to,
  dashed,
  elbow,
  lit,
}) => {
  const segs: [number, number, number, number][] = !elbow
    ? [[from[0], from[1], to[0], to[1]]]
    : elbow === "h"
      ? [
          [from[0], from[1], to[0], from[1]],
          [to[0], from[1], to[0], to[1]],
        ]
      : [
          [from[0], from[1], from[0], to[1]],
          [from[0], to[1], to[0], to[1]],
        ];
  return (
    <svg className="pointer-events-none absolute inset-0 z-10 h-full w-full" aria-hidden="true">
      {segs.map(([x1, y1, x2, y2], i) => (
        <line
          key={i}
          x1={`${x1}%`}
          y1={`${y1}%`}
          x2={`${x2}%`}
          y2={`${y2}%`}
          stroke={lit ? "var(--color-accent)" : "var(--color-line-strong)"}
          strokeOpacity={lit ? 0.6 : 1}
          strokeWidth="1.5"
          strokeDasharray={dashed ? "4 4" : undefined}
          style={{ transition: "stroke 0.3s" }}
        />
      ))}
    </svg>
  );
};

/* -------------------------------------------------------------------------- */
/* Log stream                                                                  */
/* -------------------------------------------------------------------------- */

const levelColor: Record<Level, string> = {
  INFO: "text-info",
  OK: "text-ok",
  WARN: "text-warn",
  ERROR: "text-err",
};

export const LogStream: React.FC<{ logs: LogLine[]; empty: string; className?: string }> = ({ logs, empty, className = "h-40" }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Scroll the log box itself — never the page.
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [logs]);
  return (
    <div
      ref={ref}
      className={`${className} overflow-y-auto rounded-xl border border-line bg-bg/80 p-3 font-mono text-[11.5px] leading-relaxed`}
      role="log"
      aria-live="polite"
      aria-label="Simulation log"
    >
      {logs.length === 0 ? (
        <p className="text-ink-3">{empty}</p>
      ) : (
        logs.map((l) => (
          <div key={l.id} className="flex gap-3">
            <span className="hidden shrink-0 text-ink-3 sm:inline">{l.ts}</span>
            <span className={`w-11 shrink-0 font-semibold ${levelColor[l.level]}`}>{l.level}</span>
            <span className="min-w-0 text-ink-2">{l.msg}</span>
          </div>
        ))
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Simulation frame (lives inside a case study's "Run it" tab)                 */
/* -------------------------------------------------------------------------- */

export const SimFrame: React.FC<{
  controls: React.ReactNode;
  stage: React.ReactNode;
  stats?: React.ReactNode;
  logs: React.ReactNode;
  note: string;
}> = ({ controls, stage, stats, logs, note }) => (
  <div>
    <div className="flex flex-wrap items-center gap-2.5 border-b border-line px-4 py-3 md:px-6">{controls}</div>
    <div className="p-4 md:p-6">
      <div className="-mx-1 overflow-x-auto px-1 pb-1">{stage}</div>
      {stats && <div className="mt-4">{stats}</div>}
      <div className="mt-4">{logs}</div>
      <p className="mt-5 text-[14.5px] leading-relaxed text-ink-3">
        <span className="font-mono text-[11px] uppercase tracking-wider text-accent">Simplified model · </span>
        {note}
      </p>
    </div>
  </div>
);

export const StatGrid: React.FC<{ items: { label: string; value: React.ReactNode; tone?: string }[] }> = ({ items }) => (
  <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-4">
    {items.map((s) => (
      <div key={s.label} className="bg-surface-2 px-4 py-3">
        <dt className="font-mono text-[10.5px] uppercase tracking-wider text-ink-3">{s.label}</dt>
        <dd className={`mt-1 font-mono text-lg font-semibold tabular-nums ${s.tone ?? "text-ink"}`}>{s.value}</dd>
      </div>
    ))}
  </dl>
);

/** Small segmented control used for sim options. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  disabled?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-xl border border-line-strong bg-bg/60 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          disabled={disabled}
          onClick={() => onChange(o.value)}
          className={`min-h-9 rounded-lg px-3 font-mono text-[12px] transition-colors disabled:opacity-50 ${
            value === o.value ? "bg-surface-4 text-ink" : "text-ink-3 hover:text-ink-2"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
