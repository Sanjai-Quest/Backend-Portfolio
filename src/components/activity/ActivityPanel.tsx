import React, { useLayoutEffect, useMemo, useRef } from "react";
import { ArrowUpRight, Code2, Flame, RefreshCw } from "lucide-react";
import { profile } from "../../data/content";
import { useInView } from "../../hooks/motion";
import { useActivity, type Day, type GithubActivity, type LeetcodeActivity } from "../../hooks/useActivity";
import { GithubIcon } from "../ui/primitives";

/* -------------------------------------------------------------------------- */
/* Heatmap                                                                     */
/* -------------------------------------------------------------------------- */

type Tone = "accent" | "warn";

const LEVELS: Record<Tone, string[]> = {
  accent: ["bg-surface-4/70", "bg-accent/25", "bg-accent/45", "bg-accent/70", "bg-accent"],
  warn: ["bg-surface-4/70", "bg-warn/25", "bg-warn/45", "bg-warn/70", "bg-warn"],
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKS = 53;

/** Lay days out as week columns (Sunday on top), most recent week last. */
function toWeeks(days: Day[]): (Day | null)[][] {
  const recent = days.slice(-(WEEKS * 7));
  if (!recent.length) return [];
  const firstDow = new Date(`${recent[0].date}T00:00:00Z`).getUTCDay();
  const cells: (Day | null)[] = [...Array<null>(firstDow).fill(null), ...recent];
  const weeks: (Day | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks.slice(-WEEKS);
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

const Heatmap: React.FC<{ days: Day[] | null; tone: Tone; unit: string; label: string }> = ({ days, tone, unit, label }) => {
  const scroller = useRef<HTMLDivElement>(null);
  const weeks = useMemo(() => (days ? toWeeks(days) : Array.from({ length: WEEKS }, () => Array<null>(7).fill(null))), [days]);

  // On narrow screens show the most recent weeks first.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [weeks]);

  const months = weeks.map((w, i) => {
    const d = w.find(Boolean);
    if (!d) return "";
    const m = Number(d.date.slice(5, 7)) - 1;
    const prev = weeks[i - 1]?.find(Boolean);
    return !prev || Number(prev.date.slice(5, 7)) - 1 !== m ? MONTHS[m] : "";
  });

  return (
    <div ref={scroller} className="-mx-1 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]" role="img" aria-label={label}>
      <div className="w-max">
        <div className="mb-1.5 grid grid-flow-col gap-[3px] font-mono text-[10px] text-ink-3" style={{ gridTemplateColumns: `repeat(${weeks.length}, 11px)` }}>
          {months.map((m, i) => (
            <span key={i} className="overflow-visible whitespace-nowrap">
              {m}
            </span>
          ))}
        </div>
        <div className={`grid grid-flow-col grid-rows-7 gap-[3px] ${days ? "" : "animate-pulse"}`} style={{ gridTemplateColumns: `repeat(${weeks.length}, 11px)` }}>
          {weeks.flatMap((w, wi) =>
            Array.from({ length: 7 }, (_, di) => {
              const d = w[di];
              return (
                <span
                  key={`${wi}-${di}`}
                  title={d ? `${plural(d.count, unit)} on ${d.date}` : undefined}
                  className={`h-[11px] w-[11px] rounded-[3px] ${d ? LEVELS[tone][d.level] : days ? "bg-transparent" : "bg-surface-4/50"}`}
                />
              );
            }),
          )}
        </div>
      </div>
    </div>
  );
};

const Legend: React.FC<{ tone: Tone }> = ({ tone }) => (
  <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-ink-3" aria-hidden="true">
    less
    {LEVELS[tone].map((c) => (
      <span key={c} className={`h-[10px] w-[10px] rounded-[3px] ${c}`} />
    ))}
    more
  </span>
);

/* -------------------------------------------------------------------------- */
/* Building blocks                                                             */
/* -------------------------------------------------------------------------- */

const Stat: React.FC<{ label: string; value: React.ReactNode; hint?: string }> = ({ label, value, hint }) => (
  <div className="min-w-0">
    <dt className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-ink-3">{label}</dt>
    <dd className="mt-1.5 font-display text-[1.7rem] font-semibold leading-none tracking-[-0.02em] text-ink tabular-nums">{value}</dd>
    {hint && <dd className="mt-1 truncate font-mono text-[11px] text-ink-3">{hint}</dd>}
  </div>
);

const Skeleton: React.FC<{ w?: string }> = ({ w = "w-12" }) => <span className={`inline-block h-[1.4rem] animate-pulse rounded bg-surface-4/70 ${w}`} />;

const CardHead: React.FC<{ icon: React.ReactNode; title: string; href: string; handle: string; streak?: number }> = ({ icon, title, href, handle, streak }) => (
  <div className="flex flex-wrap items-center justify-between gap-3">
    <a href={href} target="_blank" rel="noopener noreferrer" className="group inline-flex min-w-0 items-center gap-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line-strong bg-bg/60 text-ink">{icon}</span>
      <span className="min-w-0">
        <span className="block font-display text-xl font-semibold text-ink group-hover:text-accent-strong">{title}</span>
        <span className="flex items-center gap-1 truncate font-mono text-[11.5px] text-ink-3">
          {handle} <ArrowUpRight size={12} aria-hidden="true" />
        </span>
      </span>
    </a>
    {streak !== undefined && streak > 0 && (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-warn/30 bg-warn/10 px-3 py-1.5 font-mono text-[11.5px] text-warn">
        <Flame size={13} aria-hidden="true" /> {plural(streak, "day")} streak
      </span>
    )}
  </div>
);

/* -------------------------------------------------------------------------- */
/* GitHub                                                                      */
/* -------------------------------------------------------------------------- */

const GithubCard: React.FC<{ data: GithubActivity | null; loading: boolean }> = ({ data, loading }) => (
  <article className="panel spot grid gap-8 p-6 md:p-8 lg:grid-cols-[minmax(0,300px)_1fr] lg:items-center lg:gap-10">
    <div>
      <CardHead icon={<GithubIcon size={20} />} title="GitHub" href={profile.github} handle={profile.githubHandle} streak={data?.currentStreak} />
      <dl className="mt-7 grid grid-cols-3 gap-4">
        <Stat label="Last year" value={loading ? <Skeleton /> : (data?.total ?? "—")} hint="contributions" />
        <Stat label="Active" value={loading ? <Skeleton w="w-10" /> : (data?.activeDays ?? "—")} hint="days" />
        <Stat label="Best run" value={loading ? <Skeleton w="w-8" /> : (data?.longestStreak ?? "—")} hint="days" />
      </dl>
    </div>
    <div className="min-w-0">
      <Heatmap
        days={data?.days ?? null}
        tone="accent"
        unit="contribution"
        label={data ? `GitHub contributions: ${data.total} in the last year` : "GitHub contributions loading"}
      />
      <div className="mt-3 flex justify-end">
        <Legend tone="accent" />
      </div>
    </div>
  </article>
);

/* -------------------------------------------------------------------------- */
/* LeetCode                                                                    */
/* -------------------------------------------------------------------------- */

const DIFFS = [
  { key: "easy", label: "Easy", color: "bg-ok", text: "text-ok" },
  { key: "medium", label: "Medium", color: "bg-warn", text: "text-warn" },
  { key: "hard", label: "Hard", color: "bg-err", text: "text-err" },
] as const;

const Ring: React.FC<{ solved: number; total: number }> = ({ solved, total }) => {
  const r = 42;
  const c = 2 * Math.PI * r;
  const frac = total ? Math.min(1, solved / total) : 0;
  return (
    <div className="relative h-[116px] w-[116px] shrink-0">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-surface-4)" strokeWidth="7" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="var(--color-warn)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${Math.max(frac * c, 2)} ${c}`}
          className="transition-[stroke-dasharray] duration-1000 ease-[var(--ease-out-expo)]"
        />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span className="font-display text-[1.9rem] font-semibold leading-none text-ink tabular-nums">{solved || "—"}</span>
        <span className="mt-1 font-mono text-[10.5px] text-ink-3">/ {total || "—"} solved</span>
      </div>
    </div>
  );
};

const ago = (ts: number) => {
  const s = Math.max(0, Date.now() / 1000 - ts);
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
};

const LeetcodeCard: React.FC<{ data: LeetcodeActivity | null; loading: boolean }> = ({ data, loading }) => (
  <article className="panel spot grid gap-8 p-6 md:p-8 lg:grid-cols-[minmax(0,300px)_1fr] lg:gap-10">
    <div>
      <CardHead icon={<Code2 size={19} aria-hidden="true" />} title="LeetCode" href={profile.leetcode} handle={profile.leetcodeHandle} streak={data?.currentStreak} />
      <div className="mt-7 flex items-center gap-6">
        <Ring solved={data?.solved.all ?? 0} total={data?.totals.all ?? 0} />
        <ul className="min-w-0 flex-1 space-y-3">
          {DIFFS.map((d) => {
            const got = data?.solved[d.key] ?? 0;
            const of = data?.totals[d.key] ?? 0;
            return (
              <li key={d.key}>
                <div className="flex items-baseline justify-between font-mono text-[11.5px]">
                  <span className={d.text}>{d.label}</span>
                  <span className="text-ink-2 tabular-nums">
                    {loading ? "…" : got}
                    <span className="text-ink-3">/{of || "—"}</span>
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-4">
                  <div
                    className={`h-full origin-left rounded-full ${d.color} transition-transform duration-1000 ease-[var(--ease-out-expo)]`}
                    style={{ transform: `scaleX(${of ? Math.max(got / of, 0.015) : 0})` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
    <div className="flex min-w-0 flex-col">
      <dl className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Submissions" value={loading ? <Skeleton /> : (data?.submissions ?? "—")} hint="last year" />
        <Stat label="Active" value={loading ? <Skeleton w="w-10" /> : (data?.activeDays ?? "—")} hint="days, all time" />
        <Stat label="Max streak" value={loading ? <Skeleton w="w-8" /> : (data?.maxStreak ?? "—")} hint="days" />
        <Stat label="Rank" value={loading ? <Skeleton w="w-16" /> : data?.ranking ? `${Math.round(data.ranking / 1000)}k` : "—"} hint="global" />
      </dl>
      <Heatmap
        days={data?.days ?? null}
        tone="warn"
        unit="submission"
        label={data ? `LeetCode submissions: ${data.submissions} in the last year` : "LeetCode submissions loading"}
      />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        {data?.recent[0] ? (
          <a
            href={`https://leetcode.com/problems/${data.recent[0].slug}/`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-w-0 items-center gap-2 font-mono text-[11.5px] text-ink-3 hover:text-warn"
          >
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-ok" aria-hidden="true" />
            <span className="truncate">
              Last accepted: <span className="text-ink-2">{data.recent[0].title}</span> · {ago(data.recent[0].timestamp)}
            </span>
          </a>
        ) : (
          <span />
        )}
        <Legend tone="warn" />
      </div>
    </div>
  </article>
);

/* -------------------------------------------------------------------------- */
/* Panel                                                                       */
/* -------------------------------------------------------------------------- */

const Fallback: React.FC = () => (
  <div className="panel flex flex-col items-start gap-5 p-6 md:flex-row md:items-center md:justify-between md:p-8">
    <p className="max-w-xl text-[15.5px] leading-relaxed text-ink-2">
      The live feed is taking a break right now. The streaks are still happening, you can see them at the source.
    </p>
    <div className="flex flex-wrap gap-2">
      {[
        { href: profile.github, label: "GitHub", icon: <GithubIcon size={15} /> },
        { href: profile.leetcode, label: "LeetCode", icon: <Code2 size={15} aria-hidden="true" /> },
      ].map((l) => (
        <a
          key={l.label}
          href={l.href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line-strong px-4 text-sm text-ink-2 transition-colors hover:border-accent/50 hover:text-accent"
        >
          {l.icon} {l.label} <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      ))}
    </div>
  </div>
);

export const ActivityPanel: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  const near = useInView(ref, { once: true, rootMargin: "600px" });
  const state = useActivity(near);

  if (state.status === "error") {
    return (
      <div ref={ref}>
        <Fallback />
      </div>
    );
  }

  const loading = state.status === "loading";
  const data = state.status === "ready" ? state.data : null;
  const minutes = data ? Math.max(0, Math.round((Date.now() - Date.parse(data.updatedAt)) / 60000)) : null;

  return (
    <div ref={ref} className="flex flex-col gap-5">
      {(loading || data?.github) && <GithubCard data={data?.github ?? null} loading={loading} />}
      {(loading || data?.leetcode) && <LeetcodeCard data={data?.leetcode ?? null} loading={loading} />}
      <p className="flex items-center gap-2 font-mono text-[11px] text-ink-3">
        <RefreshCw size={11} className={loading ? "animate-spin" : ""} aria-hidden="true" />
        {loading ? "Fetching live data…" : `Live from GitHub and LeetCode · updated ${minutes === 0 ? "just now" : `${minutes} min ago`} · refreshes every 30 min`}
      </p>
    </div>
  );
};
