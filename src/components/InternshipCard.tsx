import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { experience } from "../data/content";
import { Chip, GithubIcon } from "./ui/primitives";

/** The Retech AI internship and the project built there, ChatBotV2. */
export const InternshipCard: React.FC<{ compact?: boolean; footer?: React.ReactNode }> = ({ compact = false, footer }) => {
  const { project } = experience;
  const bullets = compact ? experience.bullets.slice(0, 2) : experience.bullets;
  return (
    <article className="panel spot corners relative h-full p-6 md:p-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="font-display text-2xl font-semibold tracking-[-0.01em] text-ink md:text-3xl">{experience.role}</h3>
          <p className="mt-1 text-lg text-accent">{experience.company}</p>
        </div>
        <div className="font-mono text-xs text-ink-3 sm:text-right">
          <div>{experience.period}</div>
          <div>{experience.location}</div>
        </div>
      </div>

      <div className="mt-8 rounded-xl border border-line bg-bg/50 p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-3">Project · {project.kicker}</span>
          <a
            href={project.repo}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex min-h-10 items-center gap-2 rounded-full border border-line-strong px-3.5 font-display text-lg font-semibold text-ink transition-colors hover:border-accent/50 hover:text-accent-strong"
          >
            <GithubIcon size={16} /> {project.name}
            <ArrowUpRight size={15} className="text-ink-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
          </a>
        </div>
        <p className="mt-4 text-[15.5px] leading-relaxed text-ink-2">{project.summary}</p>
        <dl className="mt-5 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3">
          {experience.stats.map((s) => (
            <div key={s.label} className="bg-surface-2 p-4">
              <dt className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-ink-3">{s.label}</dt>
              <dd className="mt-2 font-display text-[1.7rem] font-semibold leading-none tracking-[-0.02em] text-ink">{s.value}</dd>
              <dd className="mt-2 font-mono text-[11px] leading-snug text-ink-3">{s.note}</dd>
            </div>
          ))}
        </dl>
      </div>

      <ul className="mt-8 space-y-4">
        {bullets.map((b) => (
          <li key={b} className="flex gap-4 text-[15.5px] leading-relaxed text-ink-2">
            <span aria-hidden="true" className="mt-[9px] h-[5px] w-[5px] shrink-0 rotate-45 bg-accent/80" />
            <span>{b}</span>
          </li>
        ))}
      </ul>
      {compact && experience.bullets.length > bullets.length && (
        <Link to="/about#experience" className="relative z-10 mt-4 inline-block font-mono text-[12px] text-ink-3 hover:text-accent">
          + {experience.bullets.length - bullets.length} more on the About page
        </Link>
      )}

      <div className="mt-8 flex flex-wrap gap-2">
        {experience.tech.map((t) => (
          <Chip key={t}>{t}</Chip>
        ))}
      </div>
      {footer && <div className="mt-8">{footer}</div>}
    </article>
  );
};
