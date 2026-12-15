import React from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight, FileDown, GraduationCap, Mail, Trophy } from "lucide-react";
import { capabilities, education, experience, metrics, profile, projects } from "../data/content";
import { projectDiagrams } from "../data/diagrams";
import { ArchDiagram } from "../components/ArchDiagram";
import { HeroTerminal } from "../components/HeroTerminal";
import { CountUp } from "../components/CountUp";
import { TraceWaterfall } from "../components/TraceWaterfall";
import { Seo } from "../components/Seo";
import {
  ButtonLink,
  Chip,
  Container,
  GithubIcon,
  LinkedinIcon,
  Reveal,
  SectionHeading,
  StatusPill,
} from "../components/ui/primitives";

const ease = [0.16, 1, 0.3, 1] as const;

const Hero: React.FC = () => {
  const reduce = useReducedMotion();
  const item = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 22 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.8, delay, ease },
        };

  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden">
      <div className="blueprint blueprint-fade pointer-events-none absolute inset-0" aria-hidden="true" />
      <Container className="relative grid grid-cols-1 items-center gap-14 pb-20 pt-12 md:pt-20 lg:grid-cols-[1.08fr_1fr] lg:gap-10 lg:pb-28">
        <div>
          <motion.div {...item(0)} className="mb-8 flex flex-wrap items-center gap-3">
            <StatusPill>Open to full-time backend roles</StatusPill>
            <span className="font-mono text-xs text-ink-3">
              <span className="text-ok">GET</span> / <span className="text-ink-3">→ 200 OK</span>
            </span>
          </motion.div>

          <motion.h1
            {...item(0.08)}
            id="hero-title"
            className="font-display text-[3.4rem] font-semibold leading-[0.95] tracking-[-0.012em] text-ink sm:text-[5rem] lg:text-[6.2rem]"
          >
            {profile.name}
            <span className="mt-3 block text-[0.52em] font-medium leading-[1.05] tracking-[-0.005em] text-ink-2">
              Backend Engineer<span className="text-accent">.</span>
            </span>
          </motion.h1>

          <motion.p {...item(0.16)} className="mt-8 max-w-xl text-lg leading-relaxed text-ink-2">
            I build Java &amp; Spring Boot services around caches, message queues and event streams — and I prove every concept I learn by
            shipping it. {education.year} at {education.college}.
          </motion.p>

          <motion.div {...item(0.24)} className="mt-10 flex flex-wrap items-center gap-3">
            <ButtonLink to="/projects" variant="primary" iconRight={ArrowRight}>
              View case studies
            </ButtonLink>
            <ButtonLink to={profile.resume} icon={FileDown}>
              Download résumé
            </ButtonLink>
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
          </motion.div>
        </div>

        {/* Identity node + live request */}
        <motion.div {...item(0.2)} className="relative mx-auto w-full max-w-[520px] lg:mr-0">
          <div className="corners relative ml-auto w-[68%] overflow-hidden rounded-2xl border border-line-strong bg-surface-2 sm:w-[60%]">
            <img
              src={profile.photo}
              alt={`Portrait of ${profile.name}`}
              width={720}
              height={1080}
              className="aspect-[4/5] w-full object-cover object-top"
              fetchPriority="high"
            />
            <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-bg/90 via-bg/50 to-transparent px-4 pb-10 pt-3">
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="text-ink-2">identity-service</span>
                <span className="inline-flex items-center gap-1.5 text-ok">
                  <span className="h-1.5 w-1.5 rounded-full bg-ok" aria-hidden="true" /> healthy
                </span>
              </div>
            </div>
          </div>
          <div className="relative z-10 -mt-[38%] w-[92%] sm:-mt-[30%]">
            <HeroTerminal />
          </div>
        </motion.div>
      </Container>
    </section>
  );
};

const ProofStrip: React.FC = () => (
  <section aria-label="Proof points" className="border-y border-line bg-surface/50">
    <Container>
      <ul className="grid grid-cols-2 lg:grid-cols-4">
        {metrics.map((m, i) => (
          <li
            key={m.label}
            className={`border-line ${i % 2 === 1 ? "border-l" : ""} ${i >= 2 ? "border-t lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""}`}
          >
            <Link to={m.href} className="group block h-full px-4 py-8 transition-colors hover:bg-surface-2/70 sm:px-7 sm:py-10">
              <div className="font-display text-4xl font-semibold tracking-[-0.005em] text-ink sm:text-5xl">
                {m.display ? m.display : <CountUp value={m.value} prefix={m.prefix} suffix={m.suffix} />}
              </div>
              <div className="mt-2 text-[15px] font-medium text-ink-2">{m.label}</div>
              <div className="mt-1 flex items-start gap-1 font-mono text-[11.5px] leading-snug text-ink-3 group-hover:text-accent">
                <span>{m.source}</span>
                <ArrowUpRight size={12} className="mt-0.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </Container>
  </section>
);

const FeaturedWork: React.FC = () => {
  const [lead, ...rest] = projects.filter((p) => p.featured);
  return (
    <section aria-labelledby="work-title" className="py-24 md:py-32">
      <Container>
        <Reveal>
          <SectionHeading
            id="work-title"
            path="/projects?featured=true"
            title="Systems I've designed and shipped"
            lede="Each project is a running service with its own architecture — not a tutorial clone. Start with the flagship."
            action={
              <ButtonLink to="/projects" variant="ghost" iconRight={ArrowRight}>
                All 5 case studies
              </ButtonLink>
            }
          />
        </Reveal>

        <Reveal>
          <Link
            to={`/projects#${lead.id}`}
            className="panel corners group grid grid-cols-1 gap-8 overflow-hidden p-6 transition-colors hover:border-line-strong md:p-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12"
          >
            <div className="flex flex-col">
              <span className="font-mono text-xs uppercase tracking-[0.16em] text-accent">Flagship · {lead.kicker}</span>
              <h3 className="mt-4 font-display text-4xl font-semibold tracking-[-0.005em] text-ink md:text-5xl">{lead.title}</h3>
              <p className="mt-4 text-[17px] leading-relaxed text-ink-2">{lead.description}</p>
              <ul className="mt-6 space-y-2.5 text-[15px] text-ink-2">
                {lead.highlights.slice(1, 5).map((h) => (
                  <li key={h} className="flex gap-3">
                    <span aria-hidden="true" className="mt-2.5 h-1 w-3 shrink-0 rounded-full bg-accent/70" />
                    {h}
                  </li>
                ))}
              </ul>
              <div className="mt-8 flex flex-wrap gap-2">
                {lead.tech.map((t) => (
                  <Chip key={t}>{t}</Chip>
                ))}
              </div>
              <span className="mt-auto inline-flex items-center gap-2 pt-8 text-sm font-medium text-accent">
                Read the case study <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </div>
            <div className="rounded-xl border border-line bg-bg/60 p-4 md:p-6">
              <div className="mb-3 flex items-center justify-between font-mono text-[11px] text-ink-3">
                <span>topology · {lead.id}</span>
                <span className="inline-flex items-center gap-1.5 text-ok">
                  <span className="h-1.5 w-1.5 rounded-full bg-ok" aria-hidden="true" /> live
                </span>
              </div>
              <ArchDiagram diagram={projectDiagrams[lead.id]} label={lead.altText} minWidth={420} />
            </div>
          </Link>
        </Reveal>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {rest.map((p, i) => (
            <Reveal key={p.id} delay={i * 0.08}>
              <Link
                to={`/projects#${p.id}`}
                className="panel group flex h-full flex-col p-6 transition-colors hover:border-line-strong md:p-8"
              >
                <div className="flex items-start justify-between gap-4">
                  <span className="font-mono text-xs uppercase tracking-[0.16em] text-ink-3">{p.kicker}</span>
                  {p.recognition && (
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-warn/30 bg-warn/10 px-2.5 py-1 font-mono text-[11px] text-warn">
                      <Trophy size={12} aria-hidden="true" /> {p.recognition}
                    </span>
                  )}
                </div>
                <h3 className="mt-4 font-display text-3xl font-semibold tracking-[-0.005em] text-ink">{p.title}</h3>
                <p className="mt-3 text-[15.5px] leading-relaxed text-ink-2">{p.description}</p>
                <div className="mt-6 flex flex-wrap gap-2">
                  {p.tech.slice(0, 5).map((t) => (
                    <Chip key={t}>{t}</Chip>
                  ))}
                  {p.tech.length > 5 && <Chip>+{p.tech.length - 5}</Chip>}
                </div>
                <span className="mt-auto inline-flex items-center gap-2 pt-8 text-sm font-medium text-accent">
                  Case study <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
};

const ExperienceBlock: React.FC = () => (
  <section aria-labelledby="exp-title" className="pb-24 md:pb-32">
    <Container>
      <Reveal>
        <SectionHeading id="exp-title" path="/experience" title="Where it ran in production" />
      </Reveal>
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Reveal>
          <article className="panel corners h-full p-6 md:p-10">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="font-display text-2xl font-semibold tracking-[-0.005em] text-ink md:text-3xl">{experience.role}</h3>
                <p className="mt-1 text-lg text-accent">{experience.company}</p>
              </div>
              <div className="font-mono text-xs text-ink-3 sm:text-right">
                <div>{experience.period}</div>
                <div>{experience.location}</div>
              </div>
            </div>
            <ul className="mt-8 space-y-4">
              {experience.bullets.map((b) => (
                <li key={b} className="flex gap-4 text-[15.5px] leading-relaxed text-ink-2">
                  <span aria-hidden="true" className="mt-2.5 h-1 w-3 shrink-0 rounded-full bg-accent/70" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-2">
              {experience.tech.map((t) => (
                <Chip key={t}>{t}</Chip>
              ))}
            </div>
          </article>
        </Reveal>
        <Reveal delay={0.08}>
          <div className="flex h-full flex-col gap-6">
            <article className="panel p-6 md:p-8">
              <div className="flex items-center gap-3 text-ink-3">
                <GraduationCap size={18} aria-hidden="true" />
                <span className="font-mono text-xs uppercase tracking-[0.16em]">Education</span>
              </div>
              <h3 className="mt-4 font-display text-2xl font-semibold tracking-[-0.005em] text-ink">{education.college}</h3>
              <dl className="mt-6 grid grid-cols-2 gap-4">
                <div className="rounded-xl border border-line bg-bg/50 p-4">
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-ink-3">Status</dt>
                  <dd className="mt-1 text-lg font-medium text-ink">{education.year}</dd>
                </div>
                <div className="rounded-xl border border-line bg-bg/50 p-4">
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-ink-3">CGPA</dt>
                  <dd className="mt-1 text-lg font-medium text-ink">{education.cgpa}</dd>
                </div>
              </dl>
            </article>
            <Link
              to="/architecture#cache"
              className="panel group flex flex-1 flex-col justify-between gap-6 p-6 transition-colors hover:border-line-strong md:p-8"
            >
              <p className="text-[15.5px] leading-relaxed text-ink-2">
                The 38% latency win came from a Redis cache-aside layer. You can watch the same hit / miss path run in the lab.
              </p>
              <span className="inline-flex items-center gap-2 text-sm font-medium text-accent">
                Run the cache simulation <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </Link>
          </div>
        </Reveal>
      </div>
    </Container>
  </section>
);

const Capabilities: React.FC = () => (
  <section aria-labelledby="cap-title" className="pb-24 md:pb-32">
    <Container>
      <Reveal>
        <SectionHeading
          id="cap-title"
          path="/capabilities"
          title="Every skill resolves to proof"
          lede="No progress bars, no self-ratings. Each capability links to the place it was actually used."
        />
      </Reveal>
      <div className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        {capabilities.map((c, i) => (
          <Reveal key={c.name} delay={(i % 4) * 0.05} className="bg-surface-2">
            <div className="flex h-full flex-col p-6">
              <h3 className="font-display text-lg font-semibold tracking-[-0.005em] text-ink">{c.name}</h3>
              <p className="mt-2 flex-1 text-[14.5px] leading-relaxed text-ink-3">{c.description}</p>
              <div className="mt-5 flex flex-wrap gap-1.5">
                {c.proof.map((pr) => (
                  <Link
                    key={pr.label}
                    to={pr.href}
                    className="inline-flex min-h-8 items-center gap-1 rounded-full border border-line-strong px-2.5 font-mono text-[11.5px] text-ink-2 transition-colors hover:border-accent/50 hover:text-accent"
                  >
                    {pr.label}
                    <ArrowUpRight size={11} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </Container>
  </section>
);

const Explore: React.FC = () => (
  <section aria-labelledby="trace-title" className="pb-24 md:pb-32">
    <Container>
      <Reveal>
        <SectionHeading
          id="trace-title"
          path="/trace"
          title="This site is one traced request"
          lede="Every page is a downstream service. Follow any span."
        />
      </Reveal>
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
        <div className="corners relative overflow-hidden rounded-3xl border border-line-strong bg-surface-2 px-6 py-14 text-center md:px-16 md:py-20">
          <div className="blueprint blueprint-fade pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="relative">
            <span className="font-mono text-xs text-ink-3">
              <span className="text-mutation">POST</span> /contact
            </span>
            <h2 id="cta-title" className="mx-auto mt-4 max-w-2xl font-display text-4xl font-semibold tracking-[-0.005em] text-ink md:text-5xl">
              Hiring for backend? Let's open a connection.
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-lg text-ink-2">{profile.status} I reply to every message.</p>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <ButtonLink to="/contact" variant="primary" iconRight={ArrowRight}>
                Send a message
              </ButtonLink>
              <ButtonLink to={`mailto:${profile.email}`} icon={Mail}>
                {profile.email}
              </ButtonLink>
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
    <ProofStrip />
    <FeaturedWork />
    <ExperienceBlock />
    <Capabilities />
    <Explore />
    <ContactCta />
  </>
);
