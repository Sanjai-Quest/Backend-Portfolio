import React, { useCallback, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Award, Expand, GraduationCap, Info, Plane, Play, Quote } from "lucide-react";
import { education, engineeringFocus, glossary, milestones, profile, toolbox } from "../data/content";
import { Seo } from "../components/Seo";
import { Lightbox } from "../components/Lightbox";
import { InternshipCard } from "../components/InternshipCard";
import { FlightPath } from "../components/FlightPath";
import { IdBadge } from "../components/IdBadge";
import { DecryptedText } from "../components/fx/DecryptedText";
import { ButtonLink, Chip, Container, Reveal, SectionHeading, StatusPill } from "../components/ui/primitives";

/** The plane parks at the last milestone reached, the one before the open "current" item. */
const stopIndex = Math.max(0, milestones.findIndex((m) => m.current) - 1);

export const About: React.FC = () => {
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null);
  const timelineRef = useRef<HTMLOListElement>(null);
  const close = useCallback(() => setLightbox(null), []);

  return (
    <>
      <Seo
        title="About — Sanjai L"
        description="About Sanjai L: final-year at Saveetha Engineering College (CGPA 8.16), AI intern at Retech Solutions (built ChatBotV2, an LLM support chatbot with a Redis cache), now focused on Java backend engineering, HackHustle 2.0 runner-up and Drestein 2026 Best Event lead."
        path="/about"
      />

      {/* Identity header */}
      <header className="relative overflow-hidden border-b border-line">
        <div className="blueprint blueprint-fade pointer-events-none absolute inset-0" aria-hidden="true" />
        <Container className="relative grid items-center gap-12 pb-16 pt-16 md:pt-24 lg:grid-cols-[1.4fr_1fr] lg:pb-24">
          <div className="animate-fade-up">
            <p className="mb-7 flex items-center gap-3 font-mono text-[12px] text-ink-3">
              <span className="text-ok">GET</span>
              <DecryptedText text="/about" className="text-ink-2" />
              <span aria-hidden="true" className="h-px w-8 bg-line-strong" />
              <span>200 OK</span>
            </p>
            <h1 className="font-display text-[2.7rem] font-semibold leading-[1.02] tracking-[-0.015em] text-ink sm:text-6xl lg:text-[4.2rem]">
              I don't stop after understanding a concept — <span className="text-accent">I build it.</span>
            </h1>
            <div className="mt-8 max-w-2xl space-y-4 text-lg leading-relaxed text-ink-2">
              {profile.bio.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            <div className="mt-8">
              <StatusPill>{profile.status}</StatusPill>
            </div>
          </div>

          <div className="mt-16 animate-fade-up [animation-delay:120ms] lg:mt-0">
            <IdBadge />
          </div>
        </Container>
      </header>

      {/* Experience */}
      <section id="experience" aria-labelledby="exp-h" className="py-24 md:py-28">
        <Container>
          <SectionHeading id="exp-h" index="01" eyebrow="Experience" title="Professional experience." />
          <Reveal>
            <InternshipCard
              footer={
                <Link
                  to="/projects?run=devsecwatch#devsecwatch"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line-strong px-4 text-sm text-ink-2 transition-colors hover:border-accent/50 hover:text-accent"
                >
                  <Play size={13} aria-hidden="true" />
                  Watch the same cache idea run inside DevSecWatch
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              }
            />
          </Reveal>
        </Container>
      </section>

      {/* Timeline */}
      <section id="timeline" aria-labelledby="tl-h" className="pb-24 md:pb-28">
        <Container>
          <SectionHeading id="tl-h" index="02" eyebrow="Milestones" title="In order. Each one shipped something." />
          <ol ref={timelineRef} className="relative">
            <FlightPath listRef={timelineRef} stopIndex={stopIndex} stopLabel={milestones[stopIndex].date} nextLabel="full-time role" />
            {milestones.map((m) => (
              <li key={m.title} className="relative grid gap-3 pb-14 pl-9 last:pb-0 md:grid-cols-[140px_1fr] md:gap-12 md:pl-0">
                <div className="font-mono text-sm text-ink-3 md:pt-1 md:text-right">{m.date}</div>
                <span
                  aria-hidden="true"
                  data-marker=""
                  className={`group/mark absolute left-0 top-1.5 z-10 grid h-[15px] w-[15px] place-items-center rounded-full border transition-colors duration-500 md:left-[160px] ${
                    m.current
                      ? "border-dashed border-accent/70 bg-bg text-accent"
                      : "border-line-strong bg-bg data-[passed=true]:border-accent data-[passed=true]:bg-accent/15"
                  }`}
                >
                  <span
                    className={`h-[5px] w-[5px] rounded-full transition-colors duration-500 ${
                      m.current ? "status-dot bg-accent" : "bg-ink-3 group-data-[passed=true]/mark:bg-accent"
                    }`}
                  />
                </span>
                <Reveal>
                  <div className="md:pl-6">
                    <h3 className="font-display text-2xl font-semibold tracking-[-0.005em] text-ink">
                      {m.href ? (
                        <Link to={m.href} className="hover:text-accent">
                          {m.title}
                        </Link>
                      ) : (
                        m.title
                      )}
                    </h3>
                    <p className="mt-1 font-mono text-[13px] text-accent">{m.subtitle}</p>
                    <p className="mt-4 max-w-3xl text-[15.5px] leading-relaxed text-ink-2">{m.description}</p>
                    {m.current && (
                      <p className="mt-5 inline-flex items-center gap-2.5 rounded-full border border-dashed border-accent/40 bg-accent/[0.06] px-3.5 py-2 font-mono text-[12px] text-accent">
                        <Plane size={13} className="rotate-90" aria-hidden="true" />
                        Holding at {milestones[stopIndex].date} · awaiting clearance for this leg
                      </p>
                    )}

                    {(m.image || m.award) && (
                      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-stretch">
                        {m.image && (
                          <button
                            type="button"
                            onClick={() => setLightbox(m.image!)}
                            className={`group relative overflow-hidden rounded-xl border border-line-strong bg-surface-2 ${
                              m.image.portrait ? "w-full sm:w-56" : "w-full sm:w-[420px]"
                            }`}
                            aria-label={`Enlarge photo: ${m.image.alt}`}
                          >
                            <img
                              src={m.image.src}
                              alt={m.image.alt}
                              loading="lazy"
                              className={`w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${
                                m.image.portrait ? "aspect-[3/4]" : "aspect-[4/3]"
                              }`}
                            />
                            <span className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-lg bg-bg/70 text-ink opacity-0 transition-opacity group-hover:opacity-100">
                              <Expand size={14} aria-hidden="true" />
                            </span>
                          </button>
                        )}
                        {m.award && (
                          <div className="corners flex flex-col justify-end rounded-xl border border-warn/25 bg-warn/[0.06] p-5 sm:max-w-xs">
                            <Award size={22} className="text-warn" aria-hidden="true" />
                            <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.18em] text-warn">Award</p>
                            <p className="mt-1 font-display text-xl font-semibold text-ink">{m.award.title}</p>
                            <p className="mt-2 text-sm text-ink-2">{m.award.org}</p>
                            <p className="font-mono text-xs text-ink-3">{m.award.event}</p>
                          </div>
                        )}
                      </div>
                    )}

                    {m.tech && (
                      <div className="mt-5 flex flex-wrap gap-2">
                        {m.tech.map((t) => (
                          <Chip key={t}>{t}</Chip>
                        ))}
                      </div>
                    )}
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* Toolbox + focus + education */}
      <section aria-labelledby="tb-h" className="pb-24 md:pb-28">
        <Container>
          <SectionHeading id="tb-h" index="03" eyebrow="Toolbox" title="Toolbox and focus." />
          <div className="grid gap-6 lg:grid-cols-3">
            <Reveal className="lg:col-span-2">
              <div className="panel h-full p-6 md:p-8">
                <dl className="grid gap-6 sm:grid-cols-2">
                  {toolbox.map((g) => (
                    <div key={g.group}>
                      <dt className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-3">{g.group}</dt>
                      <dd className="mt-3 flex flex-wrap gap-2">
                        {g.items.map((i) => (
                          <Chip key={i} tone="accent">
                            {i}
                          </Chip>
                        ))}
                      </dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-8 border-t border-line pt-6">
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-3">Engineering focus</p>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {engineeringFocus.map((f) => (
                      <li key={f}>
                        <Chip>{f}</Chip>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Reveal>
            <Reveal delay={0.06}>
              <div className="panel corners flex h-full flex-col p-6 md:p-8">
                <GraduationCap size={22} className="text-accent" aria-hidden="true" />
                <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.16em] text-ink-3">Education</p>
                <p className="mt-2 font-display text-2xl font-semibold tracking-[-0.005em] text-ink">{education.college}</p>
                <p className="mt-2 text-[15px] text-ink-2">{education.degree}</p>
                <p className="mt-1 font-mono text-xs text-ink-3">{education.period}</p>
                <div className="mt-auto grid grid-cols-2 gap-3 pt-8">
                  <div className="rounded-xl border border-line bg-bg/50 p-4">
                    <p className="font-mono text-[11px] uppercase text-ink-3">Year</p>
                    <p className="mt-1 text-lg text-ink">{education.year}</p>
                  </div>
                  <div className="rounded-xl border border-line bg-bg/50 p-4">
                    <p className="font-mono text-[11px] uppercase text-ink-3">CGPA</p>
                    <p className="mt-1 text-lg text-ink">{education.cgpa}</p>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* Transparency */}
      <section aria-labelledby="tr-h" className="pb-24 md:pb-28">
        <Container>
          <SectionHeading id="tr-h" index="04" eyebrow="Disclosure" title="How this site is actually built." />
          <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <Reveal>
              <div className="panel h-full p-6 md:p-8">
                <Info size={20} className="text-info" aria-hidden="true" />
                <div className="mt-4 space-y-4 text-[15.5px] leading-relaxed text-ink-2">
                  <p>
                    <strong className="font-semibold text-ink">Frontend stack:</strong> React, TypeScript, Vite, Tailwind CSS and React Router.
                    Animations are plain CSS, the Web Animations API and one canvas, with no animation library.
                  </p>
                  <p>
                    There is <strong className="font-semibold text-ink">no real backend service</strong> behind this site. The scan pipeline, the
                    Reel Agent chat and the claim stream in the Run it tabs are simulations, made with animation and sample data to explain each project. They do
                    not run real infrastructure. Two things are real: the PlanWizz solver is a real backtracking search, and the REBOUND pit wall runs
                    the project's actual frozen model, both in your browser. The only server-side calls are the contact form and one small function
                    that fetches the live GitHub and LeetCode activity.
                  </p>
                  <p>
                    If you want to see these concepts running for real, that's what DevSecWatch (Redis, RabbitMQ, PostgreSQL, Spring Boot
                    microservices) and TriNetra AI (Kafka-compatible event backbone, Celery workers) are for.
                  </p>
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                  <ButtonLink to="/projects#devsecwatch" iconRight={ArrowRight}>
                    DevSecWatch
                  </ButtonLink>
                  <ButtonLink to="/projects#trinetra" iconRight={ArrowRight}>
                    TriNetra AI
                  </ButtonLink>
                </div>
              </div>
            </Reveal>
            <Reveal delay={0.06}>
              <div className="panel h-full p-6 md:p-8">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-3">Jargon, translated</p>
                <dl className="mt-4 divide-y divide-line">
                  {glossary.map((g) => (
                    <div key={g.term} className="py-4 first:pt-0 last:pb-0">
                      <dt className="font-mono text-sm font-semibold text-accent">{g.term}</dt>
                      <dd className="mt-1 text-[14.5px] leading-relaxed text-ink-2">{g.text}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* Mission */}
      <section aria-label="Personal mission">
        <Container>
          <Reveal>
            <figure className="relative mx-auto max-w-4xl text-center">
              <Quote size={32} className="mx-auto text-accent/60" aria-hidden="true" />
              <blockquote className="scroll-reveal mt-6 font-display text-3xl font-medium leading-snug tracking-[-0.005em] text-ink md:text-[2.6rem] md:leading-[1.2]">
                {profile.mission.split(" ").map((w, i) => (
                  <React.Fragment key={i}>
                    <span className="w" style={{ ["--i" as string]: i }}>
                      {w}
                    </span>{" "}
                  </React.Fragment>
                ))}
              </blockquote>
              <figcaption className="mt-6 font-mono text-sm text-ink-3">— {profile.name}</figcaption>
            </figure>
          </Reveal>
        </Container>
      </section>

      <Lightbox image={lightbox} onClose={close} />
    </>
  );
};
