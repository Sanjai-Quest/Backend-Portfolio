import React from "react";
import { ArrowUpRight, Lock } from "lucide-react";
import { companion } from "../data/content";
import { Chip, GithubIcon } from "./ui/primitives";

/** ChatBotV2: the public companion repo for the internship's Redis + intent-routing work. */
export const CompanionCard: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <article className="panel spot corners relative overflow-hidden p-6 md:p-8">
    <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
      <div className="min-w-0">
        <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">Companion repo · {companion.kicker}</span>
        <h3 className="mt-3 flex items-center gap-3 font-display text-2xl font-semibold tracking-[-0.01em] text-ink md:text-3xl">
          <GithubIcon size={22} />
          <a href={companion.repo} target="_blank" rel="noopener noreferrer" className="after:absolute after:inset-0 hover:text-accent-strong">
            {companion.title}
          </a>
          <ArrowUpRight size={18} className="text-ink-3" aria-hidden="true" />
        </h3>
        <p className="mt-3 max-w-2xl text-[15.5px] leading-relaxed text-ink-2">{companion.summary}</p>
      </div>
      <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-line-strong px-3 py-1.5 font-mono text-[11px] text-ink-3">
        <Lock size={11} aria-hidden="true" /> {companion.note}
      </span>
    </div>

    <dl className="mt-7 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3">
      {companion.stats.map((s) => (
        <div key={s.label} className="bg-bg/70 p-4 md:p-5">
          <dt className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-ink-3">{s.label}</dt>
          <dd className="mt-2 font-display text-[1.9rem] font-semibold leading-none tracking-[-0.02em] text-ink">{s.value}</dd>
          <dd className="mt-2 font-mono text-[11px] leading-snug text-ink-3">{s.note}</dd>
        </div>
      ))}
    </dl>

    {!compact && (
      <ul className="mt-7 grid gap-x-8 gap-y-2.5 text-[14.5px] text-ink-2 md:grid-cols-2">
        {companion.highlights.map((h) => (
          <li key={h} className="flex gap-3">
            <span aria-hidden="true" className="mt-[8px] h-[5px] w-[5px] shrink-0 rotate-45 bg-accent/80" />
            {h}
          </li>
        ))}
      </ul>
    )}

    <div className="mt-7 flex flex-wrap gap-2">
      {companion.stack.map((t) => (
        <Chip key={t}>{t}</Chip>
      ))}
    </div>
  </article>
);
