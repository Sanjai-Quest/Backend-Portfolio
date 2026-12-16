import React, { useLayoutEffect, useRef, useState } from "react";
import { familyColor, familyLabel, leaderboard, type ModelFamily } from "../../data/rebound";
import { useReducedMotion } from "../../hooks/motion";

type Season = "2025" | "2026";

/**
 * The nine models as a timing tower, ordered by mean absolute error. Switching
 * season re-sorts the tower and rows slide to their new positions (FLIP).
 */
export const TimingTower: React.FC = () => {
  const [season, setSeason] = useState<Season>("2026");
  const reduce = useReducedMotion();
  const board = leaderboard[season];
  const leader = board.rows[0].mae;
  const rowRefs = useRef(new Map<string, HTMLLIElement>());
  const before = useRef(new Map<string, number>());

  const choose = (s: Season) => {
    if (s === season) return;
    rowRefs.current.forEach((el, k) => before.current.set(k, el.getBoundingClientRect().top));
    setSeason(s);
  };

  useLayoutEffect(() => {
    if (reduce || before.current.size === 0) return;
    rowRefs.current.forEach((el, k) => {
      const was = before.current.get(k);
      if (was === undefined) return;
      const dy = was - el.getBoundingClientRect().top;
      if (Math.abs(dy) < 1) return;
      el.animate([{ transform: `translateY(${dy}px)` }, { transform: "translateY(0)" }], {
        duration: 650,
        easing: "cubic-bezier(0.16, 1, 0.3, 1)",
      });
    });
    before.current.clear();
  }, [season, reduce]);

  const lo = 0.45;
  const hi = 0.68;

  return (
    <div className="f1-panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 md:px-5">
        <div className="flex items-center gap-3">
          <span className="f1-checker h-5 w-7 rounded-sm" aria-hidden="true" />
          <span className="f1-label text-white/80">Classification · MAE s/lap</span>
        </div>
        <div role="radiogroup" aria-label="Test season" className="flex rounded-lg bg-black/50 p-1">
          {(["2025", "2026"] as Season[]).map((s) => (
            <button
              key={s}
              role="radio"
              aria-checked={season === s}
              onClick={() => choose(s)}
              className={`f1-label min-h-9 rounded-md px-3 transition-colors ${
                season === s ? "bg-[var(--f1-red)] text-white" : "text-white/55 hover:text-white"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <p className="px-4 pt-3 font-mono text-[11px] text-white/45 md:px-5">
        {board.label} · {board.n} stops · lower is better
      </p>

      <ol className="relative px-2 py-2 md:px-3" aria-label={`Models ranked by error, ${season}`}>
        {board.rows.map((r, i) => {
          const isLeader = i === 0;
          const baseline = r.family === "baseline";
          const headline = r.model === "Huber ridge";
          const width = Math.max(4, ((hi - r.mae) / (hi - lo)) * 100);
          return (
            <li
              key={r.model}
              ref={(el) => {
                if (el) rowRefs.current.set(r.model, el);
                else rowRefs.current.delete(r.model);
              }}
              className={`relative grid grid-cols-[2rem_6px_1fr_auto] items-center gap-3 rounded-md px-2 py-2 md:grid-cols-[2.2rem_6px_minmax(0,1fr)_8rem_5.5rem] ${
                headline ? "bg-white/[0.06]" : ""
              }`}
            >
              <span className={`tabular text-center font-mono text-sm font-bold ${isLeader ? "text-[var(--f1-purple)]" : "text-white/70"}`}>{i + 1}</span>
              <span className="f1-skew block h-6 w-[6px] rounded-[1px]" style={{ background: familyColor[r.family] }} title={familyLabel[r.family]} />
              <span className="min-w-0">
                <span className={`block truncate font-display text-[15px] font-semibold uppercase italic tracking-[0.01em] [word-spacing:0.14em] ${baseline ? "text-white/55" : "text-white"}`}>
                  {r.model}
                </span>
                <span className="block font-mono text-[10.5px] text-white/40">
                  {familyLabel[r.family]}
                  {headline && <span className="ml-2 text-[var(--f1-red)]">· pre-registered headline</span>}
                </span>
              </span>
              <span className="hidden h-1.5 overflow-hidden rounded-full bg-white/[0.06] md:block" aria-hidden="true">
                <span
                  className="block h-full rounded-full transition-[width] duration-700"
                  style={{ width: `${width}%`, background: isLeader ? "var(--f1-purple)" : familyColor[r.family], opacity: baseline ? 0.5 : 0.9 }}
                />
              </span>
              <span className="text-right">
                <span className={`tabular block font-mono text-[15px] font-bold ${isLeader ? "text-[var(--f1-purple)]" : "text-white"}`}>{r.mae.toFixed(3)}</span>
                <span className="tabular block font-mono text-[10.5px] text-white/45">{isLeader ? "LEADER" : `+${(r.mae - leader).toFixed(3)}`}</span>
              </span>
            </li>
          );
        })}
      </ol>

      <div className="flex flex-wrap gap-x-4 gap-y-1.5 border-t border-white/10 px-4 py-3 md:px-5">
        {(Object.keys(familyColor) as ModelFamily[]).map((f) => (
          <span key={f} className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-white/50">
            <span className="f1-skew inline-block h-3 w-1.5" style={{ background: familyColor[f] }} aria-hidden="true" />
            {familyLabel[f]}
          </span>
        ))}
      </div>
    </div>
  );
};
