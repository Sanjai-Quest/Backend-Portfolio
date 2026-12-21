import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowUpRight, Clock, ExternalLink, Network, Play, Trophy } from "lucide-react";
import { projects, type Project } from "../data/content";
import { projectDiagrams } from "../data/diagrams";
import { ArchDiagram } from "../components/ArchDiagram";
import { Seo } from "../components/Seo";
import { useActiveSection } from "../hooks/useActiveSection";
import { ButtonLink, Chip, Container, GithubIcon, PageHeader, Reveal } from "../components/ui/primitives";
import { ReboundBanner } from "../components/rebound/ReboundBanner";
import { RuneCircle } from "../components/fx/RuneCircle";

/* Simulations load only when their tab is opened. */
const SIMS: Partial<Record<string, React.LazyExoticComponent<React.FC>>> = {
  devsecwatch: React.lazy(() => import("../components/sims/ScanPipelineSim").then((m) => ({ default: m.ScanPipelineSim }))),
  trinetra: React.lazy(() => import("../components/sims/ClaimStreamSim").then((m) => ({ default: m.ClaimStreamSim }))),
  planwizz: React.lazy(() => import("../components/sims/CspSim").then((m) => ({ default: m.CspSim }))),
  reelagent: React.lazy(() => import("../components/sims/ReelChatSim").then((m) => ({ default: m.ReelChatSim }))),
};

type Tab = "architecture" | "run";

const SimFallback: React.FC = () => (
  <div className="flex h-[420px] items-center justify-center font-mono text-xs text-ink-3" role="status">
    <span className="caret mr-2 inline-block h-3 w-1.5 bg-accent" aria-hidden="true" />
    booting simulation…
  </div>
);

const Console: React.FC<{ project: Project; initial: Tab }> = ({ project: p, initial }) => {
  const Sim = SIMS[p.id];
  const [tab, setTab] = useState<Tab>(Sim ? initial : "architecture");
  const tabs: { id: Tab; label: string; icon: typeof Network }[] = [
    { id: "architecture", label: "Architecture", icon: Network },
    ...(Sim && p.sim ? [{ id: "run" as Tab, label: `Run it · ${p.sim}`, icon: Play }] : []),
  ];
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  // A link like /projects?run=trinetra#trinetra opens the simulation directly.
  useEffect(() => {
    if (initial === "run" && Sim) setTab("run");
  }, [initial, Sim]);

  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    setTab(tabs[next].id);
    refs.current[next]?.focus();
  };

  return (
    <div className="panel corners mt-10 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface/70 px-3 py-2 md:px-4">
        <div role="tablist" aria-label={`${p.title} views`} className="flex flex-wrap gap-1">
          {tabs.map((t, i) => {
            const selected = tab === t.id;
            return (
              <button
                key={t.id}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                role="tab"
                id={`${p.id}-tab-${t.id}`}
                aria-selected={selected}
                aria-controls={`${p.id}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setTab(t.id)}
                onKeyDown={(e) => onKey(e, i)}
                className={`relative inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-[13px] font-medium transition-colors ${
                  selected ? "bg-surface-4 text-ink" : "text-ink-3 hover:bg-surface-3/60 hover:text-ink-2"
                }`}
              >
                <t.icon size={14} aria-hidden="true" className={selected ? "text-accent" : ""} />
                {t.label}
                {t.id === "run" && !selected && <span className="status-dot h-1.5 w-1.5 rounded-full bg-accent text-accent" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
        <span className="hidden font-mono text-[11px] text-ink-3 sm:inline">
          {tab === "architecture" ? `topology · ${p.id}` : "client-side simulation"}
        </span>
      </div>

      <div id={`${p.id}-panel`} role="tabpanel" aria-labelledby={`${p.id}-tab-${tab}`}>
        {tab === "architecture" || !Sim ? (
          <figure className="m-0 p-4 md:p-8">
            <ArchDiagram diagram={projectDiagrams[p.id]} label={p.altText} minWidth={p.id === "cinescope" ? 520 : 560} />
            <figcaption className="mt-6 flex flex-col gap-4 border-t border-line pt-5 md:flex-row md:items-end md:justify-between">
              <p className="max-w-3xl text-[15px] leading-relaxed text-ink-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-accent">In plain English · </span>
                {p.diagramCaption}
              </p>
              {Sim && (
                <button
                  type="button"
                  onClick={() => setTab("run")}
                  className="inline-flex min-h-11 shrink-0 items-center gap-2 self-start rounded-xl border border-accent/40 bg-accent/10 px-4 text-sm font-medium text-accent-strong transition-colors hover:bg-accent/20 md:self-auto"
                >
                  <Play size={14} aria-hidden="true" /> Watch it run
                </button>
              )}
            </figcaption>
          </figure>
        ) : (
          <Suspense fallback={<SimFallback />}>
            <Sim />
          </Suspense>
        )}
      </div>
    </div>
  );
};

/** DunesDay glows emerald: see `.eldritch`, the rune circle and the title glow. */
const GLOWING = new Set(["dunesday"]);

const CaseStudy: React.FC<{ project: Project; index: number; initial: Tab }> = ({ project: p, index, initial }) => {
  const glow = GLOWING.has(p.id);
  return (
    <article
      id={p.id}
      aria-labelledby={`${p.id}-title`}
      className={
        glow
          ? "eldritch my-10 scroll-mt-28 px-5 py-12 sm:px-8 md:my-16 md:px-10 md:py-16"
          : "border-b border-line py-16 first:pt-6 last:border-b-0 md:py-24"
      }
    >
      <div className={glow ? "relative z-[1]" : undefined}>
        <Reveal>
          <div className="flex items-start gap-5 md:gap-8">
            <span
              aria-hidden="true"
              className="text-outline relative hidden select-none font-display text-[6.5rem] font-semibold leading-[0.8] tracking-[-0.04em] md:block"
            >
              {glow && (
                <RuneCircle className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[11rem] w-[11rem] -translate-x-1/2 -translate-y-1/2 opacity-70" />
              )}
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-3 font-mono text-[11.5px] uppercase tracking-[0.16em] text-ink-3">
                <span className="text-accent md:hidden">{String(index + 1).padStart(2, "0")}</span>
                <span>{p.kicker}</span>
              </div>
              <div className="mt-4 flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
                <div className="max-w-2xl">
                  <h2
                    id={`${p.id}-title`}
                    data-text={glow ? p.title : undefined}
                    className={`font-display text-[2.6rem] font-semibold leading-[1] tracking-[-0.015em] md:text-6xl ${glow ? "eldritch-title" : "text-ink"}`}
                  >
                    {p.title}
                  </h2>
                  <p className="mt-5 text-lg leading-relaxed text-ink-2">{p.description}</p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-3">
                  {p.link && (
                    <ButtonLink
                      to={p.link}
                      variant="primary"
                      icon={ExternalLink}
                      ariaLabel={`${p.linkLabel ?? "Open the live demo"} (${p.title}), opens in a new tab`}
                    >
                      {p.linkLabel ?? "Live demo"}
                    </ButtonLink>
                  )}
                  <a
                    href={p.repoLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line-strong bg-surface-3/70 px-5 text-sm font-medium text-ink transition-colors hover:border-accent/50 hover:bg-surface-4"
                  >
                    <GithubIcon size={16} />
                    Source code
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
            </div>
          </div>
        </Reveal>

        <Reveal>
          <Console project={p} initial={initial} />
        </Reveal>

        <div className="mt-12 grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:gap-14">
          <Reveal>
            <h3 className="font-mono text-[11.5px] uppercase tracking-[0.18em] text-ink-3">What it does</h3>
            <ul className="mt-5 grid gap-x-8 gap-y-3.5 sm:grid-cols-2">
              {p.highlights.map((h) => (
                <li key={h} className="flex gap-3 text-[15px] leading-relaxed text-ink-2">
                  <span aria-hidden="true" className="mt-[9px] h-[5px] w-[5px] shrink-0 rotate-45 bg-accent/80" />
                  {h}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.06}>
            <h3 className="font-mono text-[11.5px] uppercase tracking-[0.18em] text-ink-3">Runtime spec</h3>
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
      </div>
    </article>
  );
};

export const Projects: React.FC = () => {
  const ids = useMemo(() => projects.map((p) => p.id), []);
  const active = useActiveSection(ids);
  const [params] = useSearchParams();
  const runId = params.get("run");

  return (
    <>
      <Seo
        title="Work — Sanjai L"
        description="Case studies by Sanjai L with runnable demos: REBOUND (F1 pit-stop pace prediction, the real model runs in your browser), Reel Agent (Telegram agent for saved reels), DevSecWatch (Spring Boot microservices, RabbitMQ, Redis), TriNetra AI (Kafka fraud detection), PlanWizz (CSP scheduling), DunesDay (XGBoost + SHAP), CineScope (Spring Boot / MySQL)."
        path="/projects"
      />
      <PageHeader
        path="/projects"
        title={
          <>
            Seven systems. <span className="text-ink-3">Five you can run right here.</span>
          </>
        }
        lede="Newest first: REBOUND, an F1 machine-learning project whose frozen model you can run on this site. Then the systems, ordered by complexity, each with its real architecture; DevSecWatch, Reel Agent, TriNetra and PlanWizz also have a Run it tab where you can watch the flow happen step by step."
      />

      <Container className="pt-10">
        <Reveal>
          <ReboundBanner />
        </Reveal>
      </Container>

      <Container className="grid gap-10 pt-10 lg:grid-cols-[190px_1fr] lg:gap-14">
        <aside className="hidden lg:block" aria-label="Project index">
          <nav className="sticky top-28">
            <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-3">Service registry</p>
            <ul className="space-y-1 border-l border-line">
              {projects.map((p, i) => {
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
                      <span className="font-mono text-[10.5px] text-ink-3">{String(i + 1).padStart(2, "0")}</span>
                      {p.title}
                      {p.sim && <Play size={10} aria-hidden="true" className="ml-auto mr-2 text-accent/70" />}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>

        <div className="min-w-0">
          <nav aria-label="Jump to project" className="-mx-5 mb-2 flex gap-2 overflow-x-auto px-5 pb-2 lg:hidden">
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
            <CaseStudy key={p.id} project={p} index={i} initial={runId === p.id ? "run" : "architecture"} />
          ))}
        </div>
      </Container>
    </>
  );
};
