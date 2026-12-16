import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { rebound, verdicts } from "../../data/rebound";

/** Entry card for the REBOUND case study, in race livery. Used on Home and Projects. */
export const ReboundBanner: React.FC<{ className?: string }> = ({ className = "" }) => (
  <article className={`f1 glare group relative overflow-hidden rounded-[18px] border border-white/10 f1-carbon ${className}`}>
    <div className="f1-kerb h-1.5" aria-hidden="true" />
    <div className="grid gap-8 p-6 md:p-9 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center lg:gap-12">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="f1-skew inline-block bg-[var(--f1-red)] px-2.5 py-1">
            <span className="f1-unskew f1-label block text-[10px] text-white">New · Dec 2026</span>
          </span>
          <span className="f1-label text-[10px] text-white/50">Machine learning · Formula 1</span>
        </div>
        <h3 className="f1-title mt-5 text-[3rem] leading-none text-white md:text-[4.4rem]">
          <Link to={rebound.path} className="after:absolute after:inset-0 focus-visible:outline-none">
            {rebound.title}
          </Link>
        </h3>
        <p className="f1-label mt-3 text-[11px] text-[var(--f1-red)]">{rebound.kicker}</p>
        <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-white/70">
          Predicts how much faster a driver goes after a pit stop. Nine models, two seasons the models never saw, and the frozen winner runs in your browser.
        </p>
        <span className="mt-7 inline-flex items-center gap-2 text-[15px] font-semibold text-white">
          Open the pit wall
          <ArrowRight size={16} aria-hidden="true" className="text-[var(--f1-red)] transition-transform group-hover:translate-x-1" />
        </span>
      </div>

      <div className="relative rounded-xl border border-white/10 bg-black/40 p-4 md:p-5">
        <div className="flex items-center justify-between">
          <span className="f1-label text-[10px] text-white/50">Mean error · s/lap</span>
          <span className="f1-checker h-4 w-6 rounded-[2px] opacity-80" aria-hidden="true" />
        </div>
        <table className="mt-3 w-full text-left">
          <thead>
            <tr className="f1-label text-[9.5px] text-white/40">
              <th className="py-1.5 font-semibold">Season</th>
              <th className="py-1.5 text-right font-semibold">Huber ridge</th>
              <th className="py-1.5 text-right font-semibold">Baseline</th>
              <th className="py-1.5 text-right font-semibold">Gap</th>
            </tr>
          </thead>
          <tbody className="tabular font-mono text-[15px]">
            {verdicts.map((v) => (
              <tr key={v.season} className="border-t border-white/[0.07]">
                <td className="py-2.5 font-display font-semibold italic text-white">{v.season}</td>
                <td className="py-2.5 text-right font-bold text-[var(--f1-purple)]">{v.huber.toFixed(3)}</td>
                <td className="py-2.5 text-right text-white/50">{v.b1.toFixed(3)}</td>
                <td className="py-2.5 text-right text-[var(--f1-green)]">{v.diff.toFixed(3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 font-mono text-[10.5px] leading-relaxed text-white/40">Both gaps hold across the whole 95% interval. 2026 ran under new car and tyre rules.</p>
      </div>
    </div>
  </article>
);
