import React, { useEffect, useMemo, useRef, useState } from "react";
import { Ban, Pause, Play, RotateCcw, StepForward, Sunrise } from "lucide-react";
import { Button } from "../ui/primitives";
import { LogStream, SimFrame, StatGrid } from "../lab/kit";
import type { LogLine } from "../lab/useSim";
import { useReducedMotion } from "../../hooks/motion";
import { COURSES, DAYS, SLOTS, solve, type Constraints, type Step } from "./csp";

const label = (ci: number, si: number) => `${COURSES[ci].code}-${COURSES[ci].sections[si].id}`;
const at = ([d, t]: readonly [number, number]) => `${DAYS[d]} ${SLOTS[t]}`;

function describe(s: Step): Omit<LogLine, "id" | "ts"> {
  switch (s.kind) {
    case "prune":
      return { level: "WARN", msg: `prune  ${label(s.course, s.section)} — ${s.reason} (hard constraint)` };
    case "try":
      return { level: "INFO", msg: `try    ${label(s.course, s.section)}` };
    case "conflict":
      return { level: "ERROR", msg: `clash  ${label(s.course, s.section)} overlaps ${COURSES[s.with].code} at ${at(s.at)}` };
    case "assign":
      return { level: "OK", msg: `assign ${label(s.course, s.section)}` };
    case "backtrack":
      return { level: "WARN", msg: `back   no section of ${COURSES[s.course].code} fits → undo the previous choice` };
    case "solved":
      return { level: "OK", msg: `solved clash-free timetable: ${s.assignment.map((si, ci) => label(ci, si)).join(", ")}` };
    case "unsat":
      return { level: "ERROR", msg: "unsat  no clash-free timetable satisfies these constraints" };
  }
}

interface View {
  assigned: number[];
  trying: { course: number; section: number } | null;
  conflict: { course: number; section: number; at: readonly [number, number] } | null;
  pruned: Set<string>;
  failedCourse: number | null;
  done: "solved" | "unsat" | null;
}

/** Replays the first `n` steps into what the UI should show. */
function replay(steps: Step[], n: number): View {
  const v: View = { assigned: [], trying: null, conflict: null, pruned: new Set(), failedCourse: null, done: null };
  for (let i = 0; i < n; i++) {
    const s = steps[i];
    v.failedCourse = null;
    if (s.kind === "prune") v.pruned.add(`${s.course}:${s.section}`);
    else if (s.kind === "try") {
      v.trying = { course: s.course, section: s.section };
      v.conflict = null;
      // Trying course k means everything from k onward has been undone.
      v.assigned = v.assigned.slice(0, s.course);
    } else if (s.kind === "conflict") v.conflict = { course: s.course, section: s.section, at: s.at };
    else if (s.kind === "assign") {
      v.assigned[s.course] = s.section;
      v.trying = null;
      v.conflict = null;
    } else if (s.kind === "backtrack") {
      v.trying = null;
      v.conflict = null;
      v.failedCourse = s.course;
      v.assigned = v.assigned.slice(0, Math.max(0, s.course - 1));
    } else if (s.kind === "solved") {
      v.assigned = [...s.assignment];
      v.done = "solved";
    } else if (s.kind === "unsat") {
      v.assigned = [];
      v.done = "unsat";
    }
  }
  return v;
}

const COURSE_TONE = ["bg-accent/20 text-accent-strong", "bg-info/20 text-info", "bg-mutation/20 text-mutation", "bg-async/20 text-async", "bg-ok/20 text-ok"];

export const CspSim: React.FC = () => {
  const reduce = useReducedMotion();
  const [constraints, setConstraints] = useState<Constraints>({ noFriday: false, noEarly: false });
  const steps = useMemo(() => solve(COURSES, constraints), [constraints]);
  const [rawN, setN] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  // Never read past the end of the current search, even for one render.
  const n = Math.min(rawN, steps.length);

  useEffect(() => {
    if (!playing) return;
    if (reduce) {
      setN(steps.length);
      setPlaying(false);
      return;
    }
    timer.current = setInterval(() => {
      setN((x) => {
        if (x >= steps.length) {
          setPlaying(false);
          return x;
        }
        return x + 1;
      });
    }, 260);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [playing, steps, reduce]);

  const view = useMemo(() => replay(steps, n), [steps, n]);
  const logs: LogLine[] = useMemo(
    () => steps.slice(0, n).map((s, i) => ({ id: i, ts: `#${String(i + 1).padStart(2, "0")}`, ...describe(s) })),
    [steps, n],
  );
  const counts = useMemo(() => {
    const seen = steps.slice(0, n);
    return {
      tries: seen.filter((s) => s.kind === "try").length,
      conflicts: seen.filter((s) => s.kind === "conflict").length,
      backtracks: seen.filter((s) => s.kind === "backtrack").length,
    };
  }, [steps, n]);

  const finished = n >= steps.length;
  // Changing a constraint re-runs the solver from scratch.
  const toggle = (k: keyof Constraints) => {
    setConstraints((c) => ({ ...c, [k]: !c[k] }));
    setN(0);
    setPlaying(false);
  };

  // Build the grid: which course occupies each (day, slot)?
  const cells = new Map<string, { ci: number; si: number; ghost?: boolean }>();
  view.assigned.forEach((si, ci) => {
    if (si === undefined) return;
    COURSES[ci].sections[si].meetings.forEach(([d, t]) => cells.set(`${d}:${t}`, { ci, si }));
  });
  const ghost = view.trying;
  const ghostCells = new Set(ghost ? COURSES[ghost.course].sections[ghost.section].meetings.map(([d, t]) => `${d}:${t}`) : []);
  const clashCell = view.conflict ? `${view.conflict.at[0]}:${view.conflict.at[1]}` : null;

  return (
    <SimFrame
      controls={
        <>
          <ToggleChip on={constraints.noFriday} onClick={() => toggle("noFriday")} icon={Ban}>
            No Friday classes
          </ToggleChip>
          <ToggleChip on={constraints.noEarly} onClick={() => toggle("noEarly")} icon={Sunrise}>
            No 09:00 classes
          </ToggleChip>
          <span className="mx-1 hidden h-6 w-px bg-line-strong sm:block" aria-hidden="true" />
          <Button
            variant="primary"
            icon={playing ? Pause : Play}
            onClick={() => {
              if (finished) setN(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? "Pause" : finished ? "Solve again" : n > 0 ? "Resume" : "Solve"}
          </Button>
          <Button icon={StepForward} onClick={() => setN((x) => Math.min(x + 1, steps.length))} disabled={playing || finished}>
            Step
          </Button>
          <Button variant="ghost" icon={RotateCcw} onClick={() => setN(0)} disabled={n === 0} aria-label="Reset solver">
            Reset
          </Button>
        </>
      }
      stage={
        <div className="grid gap-5 lg:grid-cols-[250px_1fr]">
          {/* Variables + domains */}
          <ol className="space-y-2" aria-label="Courses and their sections">
            {COURSES.map((c, ci) => {
              const isFailed = view.failedCourse === ci;
              return (
                <li
                  key={c.code}
                  className={`rounded-xl border px-3 py-2.5 transition-colors ${isFailed ? "border-warn/60 bg-warn/[0.06]" : "border-line bg-surface/60"}`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-ink">{c.code}</span>
                    <span className="truncate text-[12px] text-ink-3">{c.name}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {c.sections.map((s, si) => {
                      const pruned = view.pruned.has(`${ci}:${si}`);
                      const assigned = view.assigned[ci] === si;
                      const trying = view.trying?.course === ci && view.trying.section === si;
                      const clash = view.conflict?.course === ci && view.conflict.section === si;
                      return (
                        <span
                          key={s.id}
                          title={s.meetings.map(at).join(" · ")}
                          className={`inline-flex min-w-9 items-center justify-center rounded-md border px-2 py-1 font-mono text-[11px] transition-colors ${
                            pruned
                              ? "border-line text-ink-3/60 line-through"
                              : clash
                                ? "border-err bg-err/15 text-err"
                                : trying
                                  ? "border-accent border-dashed text-accent"
                                  : assigned
                                    ? `border-transparent ${COURSE_TONE[ci]}`
                                    : "border-line-strong text-ink-2"
                          }`}
                        >
                          {s.id}
                        </span>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ol>

          {/* Weekly grid */}
          <div>
            <div className="grid grid-cols-[44px_repeat(5,minmax(0,1fr))] gap-1 sm:grid-cols-[56px_repeat(5,minmax(0,1fr))] sm:gap-1.5" role="table" aria-label="Weekly timetable">
              <div role="row" className="contents">
                <span role="columnheader" />
                {DAYS.map((d, di) => (
                  <span
                    key={d}
                    role="columnheader"
                    className={`pb-1 text-center font-mono text-[11px] ${constraints.noFriday && di === 4 ? "text-err line-through" : "text-ink-3"}`}
                  >
                    {d}
                  </span>
                ))}
              </div>
              {SLOTS.map((t, ti) => (
                <div role="row" key={t} className="contents">
                  <span
                    role="rowheader"
                    className={`flex items-center font-mono text-[10.5px] ${constraints.noEarly && ti === 0 ? "text-err line-through" : "text-ink-3"}`}
                  >
                    {t}
                  </span>
                  {DAYS.map((d, di) => {
                    const key = `${di}:${ti}`;
                    const cell = cells.get(key);
                    const isGhost = ghostCells.has(key);
                    const isClash = clashCell === key;
                    const blocked = (constraints.noFriday && di === 4) || (constraints.noEarly && ti === 0);
                    return (
                      <div
                        role="cell"
                        key={d}
                        className={`relative grid h-12 place-items-center rounded-lg border text-center font-mono text-[10.5px] transition-colors sm:h-14 sm:text-[11px] ${
                          isClash
                            ? "flash border-err bg-err/20 text-err"
                            : cell
                              ? `border-transparent ${COURSE_TONE[cell.ci]}`
                              : isGhost
                                ? "border-dashed border-accent/70 text-accent"
                                : blocked
                                  ? "border-line bg-[repeating-linear-gradient(135deg,transparent_0_6px,rgb(238_133_118/0.07)_6px_12px)]"
                                  : "border-line bg-bg/50"
                        }`}
                      >
                        {cell ? label(cell.ci, cell.si) : isGhost && ghost ? label(ghost.course, ghost.section) : ""}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
            <div
              className={`mt-4 rounded-xl border px-4 py-3 font-mono text-[12px] ${
                view.done === "solved"
                  ? "border-ok/40 bg-ok/[0.07] text-ok"
                  : view.done === "unsat"
                    ? "border-err/40 bg-err/[0.07] text-err"
                    : "border-line bg-surface/60 text-ink-3"
              }`}
              role="status"
            >
              {view.done === "solved"
                ? `✓ Clash-free timetable found in ${counts.tries} tries and ${counts.backtracks} backtracks.`
                : view.done === "unsat"
                  ? "✕ No timetable exists under these hard constraints — the solver proved it by exhausting every option."
                  : n === 0
                    ? "Press Solve, or Step through the search one decision at a time."
                    : "Searching… dashed = being tried, red = clash, amber = backtracking."}
            </div>
          </div>
        </div>
      }
      stats={
        <StatGrid
          items={[
            { label: "tries", value: counts.tries },
            { label: "clashes found", value: counts.conflicts, tone: counts.conflicts ? "text-err" : "text-ink" },
            { label: "backtracks", value: counts.backtracks, tone: counts.backtracks ? "text-warn" : "text-ink" },
            {
              label: "result",
              value: view.done === "solved" ? "SAT" : view.done === "unsat" ? "UNSAT" : "—",
              tone: view.done === "solved" ? "text-ok" : view.done === "unsat" ? "text-err" : "text-ink",
            },
          ]}
        />
      }
      logs={<LogStream logs={logs} empty="$ solver idle — toggle a constraint or press Solve" className="h-36" />}
      note="This one is not a mock: it is a real backtracking search, running in your browser on five sample courses. Each course is a variable, its sections are the options, and no two classes may share a time slot. Hard constraints remove options before the search starts. Turn both on and the solver proves that no valid timetable exists."
    />
  );
};

const ToggleChip: React.FC<{ on: boolean; onClick: () => void; icon: React.ComponentType<{ size?: number; "aria-hidden"?: boolean }>; children: React.ReactNode }> = ({
  on,
  onClick,
  icon: Icon,
  children,
}) => (
  <button
    type="button"
    aria-pressed={on}
    onClick={onClick}
    className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-3.5 text-[13px] font-medium transition-colors ${
      on ? "border-err/50 bg-err/10 text-err" : "border-line-strong bg-surface-3/60 text-ink-2 hover:text-ink"
    }`}
  >
    <Icon size={15} aria-hidden={true} />
    {children}
  </button>
);
