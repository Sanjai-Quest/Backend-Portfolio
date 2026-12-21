import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Award, FileDown, GraduationCap, Mail, Play, Trophy } from "lucide-react";
import { capabilities, education, heroPhotos, metrics, milestones, profile, projects } from "../data/content";
import { projectDiagrams } from "../data/diagrams";
import { ArchDiagram } from "../components/ArchDiagram";
import { HeroTerminal } from "../components/HeroTerminal";
import { CountUp } from "../components/CountUp";
import { InternshipCard } from "../components/InternshipCard";
import { ReboundBanner } from "../components/rebound/ReboundBanner";
import { ActivityPanel } from "../components/activity/ActivityPanel";
import { Globe } from "../components/Globe";
import { TraceWaterfall } from "../components/TraceWaterfall";
import { Seo } from "../components/Seo";
import { BlurText } from "../components/fx/BlurText";
import { Magnet } from "../components/fx/Magnet";
import { ScrollVelocity } from "../components/fx/ScrollVelocity";
import { ButtonLink, Chip, Container, GithubIcon, LinkedinIcon, Reveal, SectionHeading, StatusPill } from "../components/ui/primitives";

const award = milestones.find((m) => m.award)!;

/* -------------------------------------------------------------------------- */
/* Hero                                                                        */
/* -------------------------------------------------------------------------- */

const PhotoStack: React.FC = () => (
  <div className="group/photos relative mx-auto aspect-[1/0.98] w-full max-w-[520px] lg:mr-0">
    {/* Team photo: HackHustle 2.0, behind */}
    <figure className="absolute right-0 top-0 z-0 m-0 w-[84%] rotate-[2.2deg] transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover/photos:translate-x-1 group-hover/photos:rotate-[1deg]">
      <div className="corners relative overflow-hidden rounded-2xl border border-line-strong bg-surface-2 shadow-[0_40px_80px_-30px_rgb(0_0_0/0.95)]">
        <img
          src={heroPhotos.team.src}
          alt={heroPhotos.team.alt}
          width={heroPhotos.team.width}
          height={heroPhotos.team.height}
          fetchPriority="high"
          className="aspect-[4/3] w-full object-cover"
        />
      </div>
      <figcaption className="absolute -bottom-4 right-5 flex -rotate-[2.2deg] items-center gap-2 rounded-xl border border-line-strong bg-surface-2 px-3 py-2 shadow-lg">
        <Trophy size={14} className="shrink-0 text-warn" aria-hidden="true" />
        <span className="leading-tight">
          <span className="block text-[12.5px] font-medium text-ink">Runners-up</span>
          <span className="block font-mono text-[10.5px] text-ink-3">HackHustle 2.0</span>
        </span>
      </figcaption>
    </figure>

    {/* Award photo: Drestein Best Event, front */}
    <figure className="absolute bottom-0 left-0 z-10 m-0 w-[42%] -rotate-[3.5deg] transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover/photos:-translate-x-1 group-hover/photos:-rotate-[1.5deg]">
      <div className="corners overflow-hidden rounded-2xl border border-line-strong bg-surface-2 shadow-[0_40px_80px_-24px_rgb(0_0_0/0.95)] ring-4 ring-bg">
        <img
          src={heroPhotos.award.src}
          alt={heroPhotos.award.alt}
          width={heroPhotos.award.width}
          height={heroPhotos.award.height}
          decoding="async"
          className="aspect-[3/4] w-full object-cover object-[50%_42%]"
        />
      </div>
      <figcaption className="absolute -bottom-5 left-3 right-[-18%] flex rotate-[3.5deg] items-center gap-2 rounded-xl border border-warn/30 bg-surface-2 px-3 py-2 shadow-lg">
        <Award size={15} className="shrink-0 text-warn" aria-hidden="true" />
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[12.5px] font-medium text-ink">Best Event</span>
          <span className="block truncate font-mono text-[10.5px] text-ink-3">{award.award!.event}</span>
        </span>
      </figcaption>
    </figure>
  </div>
);

const Hero: React.FC = () => (
  <section aria-labelledby="hero-title" className="relative overflow-hidden">
    <div className="blueprint blueprint-fade pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
    <div
      className="pointer-events-none absolute -right-[30%] top-[2%] aspect-square w-[150%] opacity-40 sm:-right-[18%] sm:w-[110%] lg:-right-[14%] lg:top-[-6%] lg:w-[68%] lg:opacity-100"
      aria-hidden="true"
    >
      <Globe />
    </div>
    <Container className="relative grid grid-cols-1 items-center gap-16 pb-16 pt-12 md:pb-24 md:pt-20 lg:grid-cols-[1.15fr_1fr] lg:gap-8 lg:pb-32 lg:pt-24">
      <div>
        <div className="animate-fade-up mb-9 flex flex-wrap items-center gap-3">
          <StatusPill>
            <span className="shiny">Open to full-time backend roles</span>
          </StatusPill>
        </div>

        <h1
          id="hero-title"
          className="animate-fade-up font-display text-[4rem] font-semibold leading-[0.9] tracking-[-0.022em] text-ink [word-spacing:0.08em] [animation-delay:60ms] sm:text-[6rem] lg:text-[7.4rem]"
        >
          <BlurText text={profile.name} delay={120} />
          <span className="sr-only">, </span>
          <span className="mt-4 flex items-center gap-4 text-[0.42em] font-medium leading-none tracking-[-0.01em] text-ink-2">
            <span aria-hidden="true" className="h-[3px] w-10 rounded-full bg-accent sm:w-14" />
            Backend Engineer
          </span>
        </h1>

        <p className="animate-fade-up mt-9 max-w-[34rem] text-lg leading-relaxed text-ink-2 [animation-delay:120ms] md:text-[19px]">
          I build Java &amp; Spring Boot services around caches, message queues and event streams, and I prove every concept I learn
          by shipping it.
        </p>

        <div className="animate-fade-up mt-10 flex flex-wrap items-center gap-3 [animation-delay:180ms]">
          <Magnet>
            <ButtonLink to="/projects" variant="primary" iconRight={ArrowRight}>
              See the work
            </ButtonLink>
          </Magnet>
          <a href={profile.resume} target="_blank" rel="noopener noreferrer" className="star-border inline-flex rounded-xl">
            <span className="inline-flex min-h-11 items-center gap-2 rounded-[11px] bg-surface-3 px-5 text-sm font-medium text-ink transition-colors hover:bg-surface-4">
              <FileDown size={16} aria-hidden="true" /> Résumé
            </span>
          </a>
          <div className="ml-1 flex items-center gap-1">
            {[
              { href: profile.github, label: "GitHub", icon: <GithubIcon size={18} /> },
              { href: profile.linkedin, label: "LinkedIn", icon: <LinkedinIcon size={18} /> },
              { href: `mailto:${profile.email}`, label: "Email", icon: <Mail size={18} aria-hidden="true" /> },
            ].map((s) => (
              <a
                key={s.label}
                href={s.href}
                target={s.href.startsWith("mailto:") ? undefined : "_blank"}
                rel="noopener noreferrer"
                aria-label={s.label}
                className="grid h-11 w-11 place-items-center rounded-xl text-ink-3 transition-colors hover:bg-surface-3 hover:text-ink"
              >
                {s.icon}
              </a>
            ))}
          </div>
        </div>

        <dl className="animate-fade-up mt-14 grid max-w-lg grid-cols-3 border-t border-line pt-6 [animation-delay:240ms]">
          {[
            ["Stack", "Java · Spring"],
            ["Year", education.year],
            ["CGPA", education.cgpa],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-ink-3">{k}</dt>
              <dd className="mt-1.5 text-[15px] text-ink">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="animate-fade-up [animation-delay:160ms]">
        <PhotoStack />
      </div>
    </Container>
  </section>
);

/* -------------------------------------------------------------------------- */
/* Proof bento                                                                 */
/* -------------------------------------------------------------------------- */

const Proof: React.FC = () => (
  <section aria-label="Proof points" className="relative border-y border-line bg-surface/40 py-16 md:py-20">
    <Container className="grid grid-cols-1 gap-4 lg:grid-cols-[1.1fr_1fr] lg:gap-5">
      <Reveal className="min-w-0">
        <HeroTerminal />
      </Reveal>
      <ul className="grid grid-cols-2 gap-4 lg:gap-5">
        {metrics.map((m, i) => (
          <Reveal as="li" key={m.label} delay={i * 0.06}>
            <Link to={m.href} className="panel spot group flex h-full flex-col p-5 transition-colors hover:border-line-strong sm:p-6">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-ink-3">{String(i + 1).padStart(2, "0")}</span>
              <span className="mt-auto pt-6 font-display text-[2.6rem] font-semibold leading-none tracking-[-0.02em] text-ink sm:text-[3.4rem]">
                {m.display ? m.display : <CountUp value={m.value} prefix={m.prefix} suffix={m.suffix} />}
              </span>
              <span className="mt-3 text-[15px] font-medium text-ink-2">{m.label}</span>
              <span className="mt-1 flex items-start gap-1 font-mono text-[11px] leading-snug text-ink-3 transition-colors group-hover:text-accent">
                <span>{m.source}</span>
                <ArrowUpRight size={12} className="mt-0.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
              </span>
            </Link>
          </Reveal>
        ))}
      </ul>
    </Container>
  </section>
);

/* -------------------------------------------------------------------------- */
/* Work                                                                        */
/* -------------------------------------------------------------------------- */

/** "Scan pipeline" → "scan pipeline", but keep acronyms like "CSP". */
const sentence = (s = "") => s.replace(/^([A-Z])(?=[a-z])/, (c) => c.toLowerCase());

const RunLink: React.FC<{ id: string; label: string }> = ({ id, label }) => (
  <Link
    to={`/projects?run=${id}#${id}`}
    className="relative z-10 inline-flex min-h-10 items-center gap-2 rounded-full border border-accent/35 bg-accent/10 px-3.5 font-mono text-[12px] text-accent-strong transition-colors hover:bg-accent/20"
  >
    <Play size={12} aria-hidden="true" /> {label}
  </Link>
);

const Work: React.FC = () => {
  const [lead, ...rest] = projects.filter((p) => p.featured);
  const others = projects.filter((p) => !p.featured);
  return (
    <section aria-labelledby="work-title" className="py-24 md:py-36">
      <Container>
        <SectionHeading
          id="work-title"
          index="01"
          eyebrow="Selected work"
          title={
            <>
              Systems I've designed and shipped. <span className="text-ink-3">Five of them run in your browser.</span>
            </>
          }
          action={
            <ButtonLink to="/projects" variant="ghost" iconRight={ArrowRight}>
              All 7 case studies
            </ButtonLink>
          }
        />

        {/* Newest: the F1 project, in its own livery. */}
        <Reveal className="mb-5">
          <ReboundBanner />
        </Reveal>

        {/* Flagship */}
        <Reveal>
          <article className="panel spot corners relative grid grid-cols-1 gap-8 overflow-hidden p-6 md:p-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12">
            <div className="flex flex-col">
              <span className="font-mono text-[11.5px] uppercase tracking-[0.18em] text-accent">Flagship · {lead.kicker}</span>
              <h3 className="mt-4 font-display text-[2.6rem] font-semibold leading-none tracking-[-0.015em] text-ink md:text-6xl">
                <Link to={`/projects#${lead.id}`} className="after:absolute after:inset-0 hover:text-accent-strong">
                  {lead.title}
                </Link>
              </h3>
              <p className="mt-5 text-[17px] leading-relaxed text-ink-2">{lead.description}</p>
              <ul className="mt-6 space-y-2.5 text-[15px] text-ink-2">
                {lead.highlights.slice(1, 5).map((h) => (
                  <li key={h} className="flex gap-3">
                    <span aria-hidden="true" className="mt-[9px] h-[5px] w-[5px] shrink-0 rotate-45 bg-accent/80" />
                    {h}
                  </li>
                ))}
              </ul>
              <div className="mt-auto flex flex-wrap items-center gap-3 pt-8">
                <RunLink id={lead.id} label={`Run the ${sentence(lead.sim)}`} />
                <span className="inline-flex items-center gap-2 text-sm font-medium text-ink-3">
                  Read the case study <ArrowRight size={15} aria-hidden="true" />
                </span>
              </div>
            </div>
            <div className="min-w-0 rounded-xl border border-line bg-bg/60 p-4 md:p-6">
              <div className="mb-3 flex items-center justify-between font-mono text-[11px] text-ink-3">
                <span>topology · {lead.id}</span>
                <span className="inline-flex items-center gap-1.5 text-ok">
                  <span className="h-1.5 w-1.5 rounded-full bg-ok" aria-hidden="true" /> live
                </span>
              </div>
              <ArchDiagram diagram={projectDiagrams[lead.id]} label={lead.altText} minWidth={420} />
            </div>
          </article>
        </Reveal>

        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {rest.map((p, i) => (
            <Reveal key={p.id} delay={i * 0.08}>
              <article className="panel spot relative flex h-full flex-col p-6 md:p-8">
                <div className="flex items-start justify-between gap-4">
                  <span className="font-mono text-[11.5px] uppercase tracking-[0.16em] text-ink-3">{p.kicker}</span>
                  {p.recognition && (
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-warn/30 bg-warn/10 px-2.5 py-1 font-mono text-[11px] text-warn">
                      <Trophy size={12} aria-hidden="true" /> 2nd place
                    </span>
                  )}
                </div>
                <h3 className="mt-4 font-display text-[2rem] font-semibold leading-tight tracking-[-0.01em] text-ink">
                  <Link to={`/projects#${p.id}`} className="after:absolute after:inset-0 hover:text-accent-strong">
                    {p.title}
                  </Link>
                </h3>
                <p className="mt-3 text-[15.5px] leading-relaxed text-ink-2">{p.description}</p>
                <div className="mt-6 flex flex-wrap gap-2">
                  {p.tech.slice(0, 4).map((t) => (
                    <Chip key={t}>{t}</Chip>
                  ))}
                  {p.tech.length > 4 && <Chip>+{p.tech.length - 4}</Chip>}
                </div>
                <div className="mt-auto pt-8">{p.sim && <RunLink id={p.id} label={`Run the ${sentence(p.sim)}`} />}</div>
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal>
          <ul className="mt-5 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2">
            {others.map((p) => (
              <li key={p.id} className={p.id === "dunesday" ? "eldritch-row" : "bg-surface-2"}>
                <Link to={`/projects#${p.id}`} className="group flex min-h-20 items-center justify-between gap-4 px-6 py-5 transition-colors hover:bg-surface-3">
                  <span className="min-w-0">
                    <span className={`block font-display text-xl font-semibold ${p.id === "dunesday" ? "eldritch-title" : "text-ink"}`}>{p.title}</span>
                    <span className="block truncate font-mono text-[11.5px] text-ink-3">{p.kicker}</span>
                  </span>
                  <ArrowUpRight size={18} className="shrink-0 text-ink-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </Reveal>
      </Container>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* Experience                                                                  */
/* -------------------------------------------------------------------------- */

const Experience: React.FC = () => (
  <section aria-labelledby="exp-title" className="pb-24 md:pb-36">
    <Container>
      <SectionHeading id="exp-title" index="02" eyebrow="Experience" title="Where it ran in production." />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Reveal>
          <InternshipCard compact />
        </Reveal>
        <div className="flex flex-col gap-5">
          <Reveal delay={0.06}>
            <article className="panel p-6 md:p-8">
              <div className="flex items-center gap-3 text-ink-3">
                <GraduationCap size={18} aria-hidden="true" className="text-accent" />
                <span className="font-mono text-[11px] uppercase tracking-[0.18em]">Education</span>
              </div>
              <h3 className="mt-4 font-display text-2xl font-semibold tracking-[-0.01em] text-ink">{education.college}</h3>
              <p className="mt-1.5 text-[14.5px] text-ink-2">{education.degree}</p>
              <dl className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-line bg-bg/50 p-4">
                  <dt className="font-mono text-[10.5px] uppercase tracking-wider text-ink-3">Status</dt>
                  <dd className="mt-1 text-lg font-medium text-ink">{education.year}</dd>
                </div>
                <div className="rounded-xl border border-line bg-bg/50 p-4">
                  <dt className="font-mono text-[10.5px] uppercase tracking-wider text-ink-3">CGPA</dt>
                  <dd className="mt-1 text-lg font-medium text-ink">{education.cgpa}</dd>
                </div>
              </dl>
            </article>
          </Reveal>
          <Reveal delay={0.12} className="flex-1">
            <Link
              to="/projects?run=devsecwatch#devsecwatch"
              className="panel spot group flex h-full flex-col justify-between gap-6 p-6 transition-colors hover:border-line-strong md:p-8"
            >
              <p className="text-[15.5px] leading-relaxed text-ink-2">
                ChatBotV2 puts Redis in front of the slow LLM call. DevSecWatch uses the same idea in front of the vulnerability
                scanner, and you can watch it hit and miss.
              </p>
              <span className="inline-flex items-center gap-2 text-sm font-medium text-accent">
                <Play size={14} aria-hidden="true" /> Run the scan pipeline
                <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </Link>
          </Reveal>
        </div>
      </div>
    </Container>
  </section>
);

/* -------------------------------------------------------------------------- */
/* Capabilities                                                                */
/* -------------------------------------------------------------------------- */

const Capabilities: React.FC = () => (
  <section aria-labelledby="cap-title" className="pb-24 md:pb-36">
    <Container>
      <SectionHeading
        id="cap-title"
        index="03"
        eyebrow="Capabilities"
        title="Every skill resolves to proof."
        lede="No progress bars and no self-ratings. Each capability links to the place it was actually used."
      />
      <Reveal>
        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {capabilities.map((c, i) => (
            <div key={c.name} className="spot flex flex-col bg-surface-2 p-6">
              <span className="font-mono text-[10.5px] text-ink-3">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-3 font-display text-lg font-semibold tracking-[-0.005em] text-ink">{c.name}</h3>
              <p className="mt-2 flex-1 text-[14.5px] leading-relaxed text-ink-3">{c.description}</p>
              <div className="mt-5 flex flex-wrap gap-1.5">
                {c.proof.map((pr) => (
                  <Link
                    key={pr.label}
                    to={pr.href}
                    className="inline-flex min-h-8 items-center gap-1 rounded-full border border-line-strong px-2.5 font-mono text-[11.5px] text-ink-2 transition-colors hover:border-accent/50 hover:text-accent"
                  >
                    {pr.href.includes("run=") && <Play size={9} aria-hidden="true" />}
                    {pr.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Reveal>
    </Container>
  </section>
);

const Practice: React.FC = () => (
  <section id="practice" aria-labelledby="practice-title" className="pb-24 md:pb-36">
    <Container>
      <SectionHeading
        id="practice-title"
        index="04"
        eyebrow="Daily practice"
        title={
          <>
            Something ships every day. <span className="text-ink-3">Here are the receipts.</span>
          </>
        }
        lede="Pulled live from GitHub and LeetCode. Nothing on this card is typed by hand."
      />
      <Reveal>
        <ActivityPanel />
      </Reveal>
    </Container>
  </section>
);

const Explore: React.FC = () => (
  <section aria-labelledby="trace-title" className="pb-24 md:pb-36">
    <Container>
      <SectionHeading id="trace-title" index="05" eyebrow="Site map" title="This site is one traced request." lede="Every page is a downstream span. Follow any of them." />
      <Reveal>
        <TraceWaterfall />
      </Reveal>
    </Container>
  </section>
);

const ContactCta: React.FC = () => (
  <section aria-labelledby="cta-title">
    <Container>
      <Reveal>
        <div className="corners relative overflow-hidden rounded-3xl border border-line-strong bg-surface-2 px-6 py-16 md:px-16 md:py-24">
          <div className="blueprint blueprint-fade pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="relative grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:items-end">
            <div>
              <span className="font-mono text-xs text-ink-3">
                <span className="text-mutation">POST</span> /contact
              </span>
              <h2 id="cta-title" className="mt-5 font-display text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.015em] text-ink md:text-[4rem]">
                Hiring for backend? <span className="text-accent">Let's open a connection.</span>
              </h2>
            </div>
            <div>
              <p className="text-lg text-ink-2">{profile.status} I reply to every message.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink to="/contact" variant="primary" iconRight={ArrowRight}>
                  Send a message
                </ButtonLink>
                <ButtonLink to={`mailto:${profile.email}`} icon={Mail}>
                  Email me
                </ButtonLink>
              </div>
            </div>
          </div>
        </div>
      </Reveal>
    </Container>
  </section>
);

export const Home: React.FC = () => (
  <>
    <Seo
      title="Sanjai L — Backend Engineer"
      description="Sanjai L — backend engineer (Java, Spring Boot) building distributed systems, event-driven pipelines and microservices. Final-year at Saveetha Engineering College."
      path="/"
    />
    <Hero />
    <Proof />
    <ScrollVelocity
      className="border-b border-line py-7 font-display text-[1.9rem] font-semibold uppercase tracking-[-0.01em] text-ink/80 md:py-9 md:text-[2.8rem] [&>div+div]:mt-3 [&>div+div]:text-ink-3"
      rows={[
        ["Java", "Spring Boot", "Redis", "RabbitMQ", "Kafka", "PostgreSQL", "Docker"],
        ["FastAPI", "Python", "NumPy", "WebSocket", "OAuth2", "Microservices", "Event streams"],
      ]}
    />
    <Work />
    <Experience />
    <Capabilities />
    <Practice />
    <Explore />
    <ContactCta />
  </>
);
