import React, { useMemo } from "react";
import { ArrowUpRight, Clock, ExternalLink, Trophy } from "lucide-react";
import { projects, type Project } from "../data/content";
import { projectDiagrams } from "../data/diagrams";
import { ArchDiagram } from "../components/ArchDiagram";
import { Seo } from "../components/Seo";
import { useActiveSection } from "../hooks/useActiveSection";
import { ButtonLink, Chip, Container, GithubIcon, PageHeader, Reveal } from "../components/ui/primitives";

const CaseStudy: React.FC<{ project: Project; index: number }> = ({ project: p, index }) => (
  <article id={p.id} aria-labelledby={`${p.id}-title`} className="border-b border-line py-16 first:pt-4 last:border-b-0 md:py-24">
    <Reveal>
      <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-ink-3">
        <span className="text-accent">{String(index + 1).padStart(2, "0")}</span>
        <span aria-hidden="true">/</span>
        <span>{String(projects.length).padStart(2, "0")}</span>
        <span aria-hidden="true" className="h-px w-8 bg-line-strong" />
        <span className="uppercase tracking-[0.14em]">{p.kicker}</span>
      </div>
      <div className="mt-5 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <h2 id={`${p.id}-title`} className="font-display text-4xl font-semibold tracking-[-0.005em] text-ink md:text-6xl">
            {p.title}
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-ink-2">{p.description}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-3">
          {p.link && (
            <ButtonLink to={p.link} variant="primary" icon={ExternalLink} ariaLabel={`Open the ${p.title} live demo in a new tab`}>
              Live demo
            </ButtonLink>
          )}
          <a
            href={p.repoLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line-strong bg-surface-3/70 px-5 text-sm font-medium text-ink transition-colors hover:border-accent/50 hover:bg-surface-4"
          >
            <GithubIcon size={16} />
            {p.repoLabel ?? "Source code"}
            <ArrowUpRight size={14} aria-hidden="true" className="text-ink-3" />
          </a>
        </div>
      </div>
      {(p.recognition || p.warning) && (
        <div className="mt-6 flex flex-wrap gap-3">
          {p.recognition && (
            <span className="inline-flex items-center gap-2 rounded-full border border-warn/30 bg-warn/10 px-3 py-1.5 font-mono text-xs text-warn">
              <Trophy size={13} aria-hidden="true" /> {p.recognition}
            </span>
          )}
          {p.warning && (
            <span className="inline-flex items-start gap-2 rounded-xl border border-line-strong bg-surface-2 px-3 py-1.5 text-[13px] text-ink-3">
              <Clock size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-warn" /> {p.warning}
            </span>
          )}
        </div>
      )}
    </Reveal>

    <Reveal>
      <figure className="panel corners mt-10 p-4 md:p-8">
        <div className="mb-4 flex items-center justify-between font-mono text-[11px] text-ink-3">
          <span>architecture · {p.id}</span>
          <span className="hidden sm:inline">scroll horizontally on small screens</span>
        </div>
        <ArchDiagram diagram={projectDiagrams[p.id]} label={p.altText} minWidth={p.id === "cinescope" ? 520 : 560} />
        <p className="mt-5 border-t border-line pt-5 text-[15px] leading-relaxed text-ink-2">
          <span className="font-mono text-xs uppercase tracking-wider text-accent">In plain English · </span>
          {p.diagramCaption}
        </p>
      </figure>
    </Reveal>

    <div className="mt-10 grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:gap-14">
      <Reveal>
        <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-ink-3">What it does</h3>
        <ul className="mt-5 grid gap-x-8 gap-y-3.5 sm:grid-cols-2">
          {p.highlights.map((h) => (
            <li key={h} className="flex gap-3 text-[15px] leading-relaxed text-ink-2">
              <span aria-hidden="true" className="mt-2.5 h-1 w-3 shrink-0 rounded-full bg-accent/70" />
              {h}
            </li>
          ))}
        </ul>
      </Reveal>
      <Reveal delay={0.06}>
        <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-ink-3">Runtime spec</h3>
        <dl className="mt-5 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface-2/70">
          {p.specs.map((s) => (
            <div key={s.label} className="flex items-baseline justify-between gap-4 px-4 py-3">
              <dt className="font-mono text-xs text-ink-3">{s.label}</dt>
              <dd className="text-right text-[14.5px] text-ink">{s.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 flex flex-wrap gap-2">
          {p.tech.map((t) => (
            <Chip key={t}>{t}</Chip>
          ))}
        </div>
      </Reveal>
    </div>
  </article>
);

export const Projects: React.FC = () => {
  const ids = useMemo(() => projects.map((p) => p.id), []);
  const active = useActiveSection(ids);

  return (
    <>
      <Seo
        title="Projects — Sanjai L"
        description="Backend case studies by Sanjai L: DevSecWatch (Spring Boot microservices, RabbitMQ, Redis), TriNetra AI (Kafka fraud detection), PlanWizz (CSP scheduling), DunesDay (XGBoost + SHAP), CineScope (Spring Boot / MySQL)."
        path="/projects"
      />
      <PageHeader
        path="/projects"
        service="catalog-service"
        title={
          <>
            Five services, <span className="text-ink-3">each with its own architecture.</span>
          </>
        }
        lede="Ordered by complexity — from distributed microservices with brokers and caches down to a single-node relational foundation. Every diagram below is how the system actually talks to itself."
      />

      <Container className="grid gap-10 pt-12 lg:grid-cols-[200px_1fr] lg:gap-16">
        <aside className="hidden lg:block" aria-label="Project index">
          <nav className="sticky top-28">
            <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-3">Service registry</p>
            <ul className="space-y-1 border-l border-line">
              {projects.map((p) => {
                const isActive = active === p.id;
                return (
                  <li key={p.id}>
                    <a
                      href={`#${p.id}`}
                      aria-current={isActive ? "true" : undefined}
                      className={`-ml-px flex min-h-10 items-center gap-3 border-l-2 pl-4 text-sm transition-colors ${
                        isActive ? "border-accent text-ink" : "border-transparent text-ink-3 hover:text-ink-2"
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${isActive ? "bg-ok" : "bg-surface-4"}`} aria-hidden="true" />
                      {p.title}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>

        <div className="min-w-0">
          {/* Mobile jump list */}
          <nav aria-label="Jump to project" className="-mx-5 mb-4 flex gap-2 overflow-x-auto px-5 pb-2 lg:hidden">
            {projects.map((p) => (
              <a
                key={p.id}
                href={`#${p.id}`}
                className="inline-flex min-h-10 shrink-0 items-center rounded-full border border-line-strong px-4 font-mono text-xs text-ink-2"
              >
                {p.title}
              </a>
            ))}
          </nav>
          {projects.map((p, i) => (
            <CaseStudy key={p.id} project={p} index={i} />
          ))}
        </div>
      </Container>
    </>
  );
};
