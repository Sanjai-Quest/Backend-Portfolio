import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, ExternalLink, Flag } from "lucide-react";
import { Seo } from "../components/Seo";
import { Container, GithubIcon, Reveal } from "../components/ui/primitives";
import { StartLights } from "../components/fx/StartLights";
import { SplitFlap } from "../components/fx/SplitFlap";
import { CountUp } from "../components/CountUp";
import { TimingTower } from "../components/rebound/TimingTower";
import { StintTrace } from "../components/rebound/StintTrace";
import { PitWall } from "../components/rebound/PitWall";
import { raceControl, rebound, reboundStats, stewards, teamColors, verdicts } from "../data/rebound";

/* -------------------------------------------------------------------------- */
/* Pieces                                                                      */
/* -------------------------------------------------------------------------- */

const Sector: React.FC<{ n: string; title: React.ReactNode; lede?: React.ReactNode; id: string }> = ({ n, title, lede, id }) => (
  <div className="mb-8 md:mb-10">
    <p className="flex items-center gap-3">
      <span className="f1-skew inline-block bg-[var(--f1-red)] px-2.5 py-1">
        <span className="f1-unskew f1-label block text-[10.5px] text-white">Sector {n}</span>
      </span>
      <span aria-hidden="true" className="h-px w-16 bg-white/20" />
    </p>
    <h2 id={id} className="f1-title mt-4 max-w-3xl text-[2.1rem] leading-[1] text-white sm:text-5xl">
      {title}
    </h2>
    {lede && <p className="mt-4 max-w-2xl text-[16.5px] leading-relaxed text-white/65">{lede}</p>}
  </div>
);

/** The target, drawn as the laps it's made from. */
const LapStrip: React.FC = () => {
  const laps: { k: string; label: string; role: "pre" | "in" | "out" | "post" }[] = [
    { k: "a", label: "−3", role: "pre" },
    { k: "b", label: "−2", role: "pre" },
    { k: "c", label: "−1", role: "pre" },
    { k: "d", label: "IN", role: "in" },
    { k: "e", label: "OUT", role: "out" },
    { k: "f", label: "+1", role: "post" },
    { k: "g", label: "+2", role: "post" },
  ];
  return (
    <div className="f1-panel p-4 md:p-6">
      <div className="grid grid-cols-7 gap-1.5 md:gap-2" role="img" aria-label="Three clean laps before the stop, the in-lap and out-lap, then the two racing laps after it">
        {laps.map((l) => (
          <div
            key={l.k}
            className={`f1-skew grid h-16 place-items-center rounded-sm md:h-20 ${
              l.role === "pre" ? "bg-white/[0.09]" : l.role === "post" ? "bg-[var(--f1-red)]" : "bg-white/[0.03] outline-1 -outline-offset-1 outline-dashed outline-white/20"
            }`}
          >
            <span className="f1-unskew f1-label text-[11px] text-white">{l.label}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1.5 font-mono text-[10.5px] text-white/50 md:gap-2">
        <span className="col-span-3 border-t border-white/25 pt-2 text-center">3 clean laps before → mean</span>
        <span className="col-span-2 border-t border-dashed border-white/20 pt-2 text-center">pit stop</span>
        <span className="col-span-2 border-t border-[var(--f1-red)] pt-2 text-center text-white/75">2 laps after → mean</span>
      </div>
      <div className="mt-6 flex flex-col gap-4 border-t border-white/10 pt-5 md:flex-row md:items-center md:justify-between">
        <p className="font-mono text-[15px] text-white md:text-[17px]">
          Δ = <span className="text-[var(--f1-red)]">mean(after)</span> − <span className="text-white/70">mean(before)</span>
          <span className="ml-2 text-[12px] text-white/45">s/lap · negative = faster</span>
        </p>
        <p className="inline-flex items-center gap-2 font-mono text-[12px] text-white/60">
          <Flag size={14} className="text-[var(--f1-yellow)]" aria-hidden="true" />
          Prediction made at the end of the out-lap, using only what was known by then.
        </p>
      </div>
    </div>
  );
};

/** Huber vs baseline: the 95% interval of the improvement, on a number line. */
const Verdicts: React.FC = () => {
  const lo = -0.25;
  const hi = 0.02;
  const pos = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
      {verdicts.map((v) => (
        <div key={v.season} className="f1-panel p-5">
          <div className="flex items-baseline justify-between">
            <span className="f1-title text-3xl text-white">{v.season}</span>
            <span className="font-mono text-[11px] text-white/45">
              {v.n} stops · {v.races} races
            </span>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <dt className="f1-label text-[10px] text-white/45">Huber ridge</dt>
              <dd className="tabular font-mono text-2xl font-bold text-white">{v.huber.toFixed(3)}</dd>
            </div>
            <div>
              <dt className="f1-label text-[10px] text-white/45">B1 median</dt>
              <dd className="tabular font-mono text-2xl font-bold text-white/55">{v.b1.toFixed(3)}</dd>
            </div>
          </dl>
          <div className="relative mt-6 h-10" role="img" aria-label={`Improvement ${v.diff} s per lap, 95% interval ${v.lo} to ${v.hi}, entirely below zero`}>
            <span className="absolute inset-x-0 top-1/2 h-px bg-white/15" />
            <span className="absolute top-1 h-8 w-px bg-white/50" style={{ left: pos(0) }} />
            <span className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-[var(--f1-green)]/70" style={{ left: pos(v.lo), width: `calc(${pos(v.hi)} - ${pos(v.lo)})` }} />
            <span className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-white" style={{ left: pos(v.diff) }} />
          </div>
          <div className="flex justify-between font-mono text-[10.5px] text-white/40">
            <span>−0.25</span>
            <span>0 = no better than the baseline</span>
          </div>
          <p className="mt-3 text-[14px] leading-relaxed text-white/65">
            <b className="text-white">{v.diff.toFixed(3)} s/lap</b> better, 95% interval {v.lo.toFixed(3)} to {v.hi.toFixed(3)}. The whole interval sits below zero.
          </p>
        </div>
      ))}
    </div>
  );
};

const RaceControl: React.FC = () => (
  <div className="f1-panel overflow-hidden">
    <div className="flex items-center justify-between bg-[var(--f1-yellow)] px-4 py-2 text-black md:px-5">
      <span className="f1-label text-[11px] font-bold">Race control</span>
      <span className="f1-label text-[10px] opacity-70">Result protection log</span>
    </div>
    <ol>
      {raceControl.map((m, i) => (
        <Reveal as="li" key={m.tag} delay={i * 0.07} className="grid grid-cols-[3.2rem_minmax(0,1fr)] gap-3 border-b border-white/[0.07] px-4 py-3.5 last:border-b-0 md:grid-cols-[4rem_10rem_minmax(0,1fr)] md:px-5">
          <span className="tabular font-mono text-[11px] text-white/40">MSG {String(i + 1).padStart(2, "0")}</span>
          <span
            className={`f1-label w-fit self-start rounded-sm px-1.5 py-0.5 text-[10px] ${
              m.tone === "ok" ? "bg-[var(--f1-green)]/15 text-[var(--f1-green)]" : m.tone === "warn" ? "bg-[var(--f1-yellow)]/15 text-[var(--f1-yellow)]" : "bg-white/10 text-white/80"
            } max-md:col-start-2`}
          >
            {m.tag}
          </span>
          <span className="font-mono text-[13px] uppercase leading-relaxed tracking-[0.02em] text-white/85 max-md:col-start-2">{m.text}</span>
        </Reveal>
      ))}
    </ol>
  </div>
);

/* -------------------------------------------------------------------------- */
/* Page                                                                        */
/* -------------------------------------------------------------------------- */

export const Rebound: React.FC = () => {
  const [lightsOut, setLightsOut] = useState(false);

  return (
    <div className="f1">
      <Seo
        title="REBOUND · F1 pit-stop pace prediction · Sanjai L"
        description="REBOUND predicts how much faster an F1 driver goes after a pit stop. A Huber ridge model, frozen before testing, beat the baseline on unseen 2025 and 2026 seasons. Run the real model in your browser."
        path={rebound.path}
      />

      {/* Hero */}
      <header className="relative overflow-hidden border-b border-white/10">
        <div className="f1-kerb absolute inset-x-0 top-0 h-1.5 opacity-90" aria-hidden="true" />
        <Container className="relative pb-16 pt-10 md:pb-24 md:pt-14">
          <Link to="/projects" className="inline-flex min-h-10 items-center gap-2 font-mono text-[12px] text-white/55 transition-colors hover:text-white">
            <ArrowLeft size={14} aria-hidden="true" /> All projects
          </Link>

          <div className="mt-8 flex flex-wrap items-center gap-5">
            <StartLights onOut={() => setLightsOut(true)} />
            <p className={`f1-label text-[11px] transition-colors duration-300 ${lightsOut ? "text-[var(--f1-green)]" : "text-white/40"}`} aria-live="polite">
              {lightsOut ? "Lights out and away we go" : "Formation lap…"}
            </p>
          </div>

          <h1 className="mt-8">
            <SplitFlap
              text={rebound.title}
              play={lightsOut}
              className="f1-title flex flex-wrap gap-[0.06em] text-[3.1rem] leading-none text-white sm:text-[5.6rem] lg:text-[7.6rem]"
              cellClassName="w-[0.96em] py-[0.1em] pr-[0.06em]"
            />
          </h1>
          <p className="f1-label mt-5 text-[12px] text-[var(--f1-red)]">{rebound.kicker}</p>
          <p className="mt-6 max-w-2xl text-xl leading-relaxed text-white/80 md:text-[22px]">{rebound.question}</p>
          <p className="mt-4 max-w-2xl text-[16.5px] leading-relaxed text-white/60">{rebound.answer}</p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <a
              href="#pit-wall"
              className="f1-skew group inline-flex min-h-12 items-center bg-[var(--f1-red)] px-6 text-white transition-colors hover:bg-[#ff1a0f]"
            >
              <span className="f1-unskew inline-flex items-center gap-2 text-[15px] font-semibold">
                Run the model <ArrowRight size={16} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
              </span>
            </a>
            <a
              href={rebound.repo}
              target="_blank"
              rel="noopener noreferrer"
              className="f1-skew inline-flex min-h-12 items-center border border-white/20 px-6 text-white/85 transition-colors hover:border-white/50 hover:text-white"
            >
              <span className="f1-unskew inline-flex items-center gap-2 text-[15px] font-medium">
                <GithubIcon size={16} /> Source on GitHub
              </span>
            </a>
            <a
              href={rebound.app}
              target="_blank"
              rel="noopener noreferrer"
              className="f1-skew inline-flex min-h-12 items-center border border-white/20 px-6 text-white/85 transition-colors hover:border-white/50 hover:text-white"
            >
              <span className="f1-unskew inline-flex items-center gap-2 text-[15px] font-medium">
                Full app <ExternalLink size={15} aria-hidden="true" />
              </span>
            </a>
          </div>

          <dl className="mt-14 grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-white/10 md:grid-cols-4">
            {reboundStats.map((s) => (
              <div key={s.label} className="f1-carbon px-4 py-4 md:px-5">
                <dt className="f1-label text-[10px] text-white/45">{s.label}</dt>
                <dd className="tabular mt-1 font-mono text-3xl font-bold text-white md:text-4xl">
                  <CountUp value={s.value} />
                </dd>
                <dd className="mt-1 font-mono text-[11px] text-white/40">{s.note}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </header>

      <section aria-labelledby="rb-q" className="py-20 md:py-28">
        <Container>
          <Sector
            n="1"
            id="rb-q"
            title="One number per pit stop."
            lede="Strategists already know new tyres are faster. The question is by how much, for this driver, on this tyre, today. REBOUND turns that into a single number, measured the same way for every stop."
          />
          <Reveal>
            <LapStrip />
          </Reveal>
        </Container>
      </section>

      <section aria-labelledby="rb-replay" className="pb-20 md:pb-28">
        <Container>
          <Sector
            n="2"
            id="rb-replay"
            title="Replay a stop."
            lede="Eight stops picked by fixed rules from the two test seasons: the best call, the worst miss, a typical one, and the stop where the LSTM fell apart."
          />
          <Reveal>
            <StintTrace />
          </Reveal>
        </Container>
      </section>

      <section aria-labelledby="rb-results" className="pb-20 md:pb-28">
        <Container>
          <Sector
            n="3"
            id="rb-results"
            title={
              <>
                Nine models. <span className="text-white/45">One lap of honour.</span>
              </>
            }
            lede="Every model was frozen before the season it was scored on. The simple one won: Huber ridge led 2025 and finished 0.002 s/lap behind the MLP in 2026, where the rules changed and the sequence models finished level with the baseline."
          />
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
            <Reveal>
              <TimingTower />
            </Reveal>
            <Reveal delay={0.08} className="flex flex-col gap-5">
              <Verdicts />
            </Reveal>
          </div>
        </Container>
      </section>

      <section id="pit-wall" aria-labelledby="rb-pit" className="scroll-mt-24 pb-20 md:pb-28">
        <Container>
          <Sector
            n="4"
            id="rb-pit"
            title="Box, box. You make the call."
            lede="This is the frozen 2026 model, running in your browser on the same inputs the project used. Pick a real stop, then change the tyre, the tyre age or the track temperature and watch the prediction move."
          />
          <Reveal>
            <PitWall teams={teamColors} />
          </Reveal>
          <p className="mt-4 font-mono text-[12px] text-white/50">
            The project's own Streamlit app has all six views, including season results and every stop of 2025 and 2026:{" "}
            <a href={rebound.app} target="_blank" rel="noopener noreferrer" className="text-white underline decoration-[var(--f1-red)] underline-offset-4 hover:text-[var(--f1-red)]">
              reboundf1.streamlit.app
            </a>
            . It may take a few seconds to wake up.
          </p>
        </Container>
      </section>

      <section aria-labelledby="rb-rc" className="pb-20 md:pb-28">
        <Container>
          <Sector
            n="5"
            id="rb-rc"
            title="No peeking at the answers."
            lede="A model that's tuned after seeing the test set is fiction. Each step below is a git tag or commit in the repo, made before the result it protects."
          />
          <RaceControl />
        </Container>
      </section>

      <section aria-labelledby="rb-st" className="pb-20 md:pb-28">
        <Container>
          <Sector n="6" id="rb-st" title="Stewards' decision: why the LSTM lost." lede="Losing models get a written explanation too, backed by the numbers." />
          <div className="grid gap-4 md:grid-cols-3">
            {stewards.map((d, i) => (
              <Reveal key={d.title} delay={i * 0.08} className="f1-panel flex flex-col p-5">
                <p className="f1-label text-[10px] text-white/40">Document {String(i + 1).padStart(2, "0")}</p>
                <h3 className="f1-title mt-3 text-2xl leading-tight text-white">{d.title}</h3>
                <p className="mt-3 border-l-2 border-[var(--f1-red)] pl-3 font-mono text-[12.5px] leading-relaxed text-white/85">{d.finding}</p>
                <p className="mt-3 text-[14.5px] leading-relaxed text-white/60">{d.body}</p>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section aria-label="Stack and credits" className="pb-24 md:pb-32">
        <Container>
          <div className="f1-panel overflow-hidden">
            <div className="f1-checker h-3 opacity-80" aria-hidden="true" />
            <div className="flex flex-col gap-6 p-5 md:flex-row md:items-center md:justify-between md:p-7">
              <div>
                <p className="f1-label text-[10px] text-white/45">Built with</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {rebound.tech.map((t) => (
                    <li key={t} className="rounded-sm border border-white/15 px-2.5 py-1 font-mono text-[12px] text-white/80">
                      {t}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 max-w-xl text-[13.5px] leading-relaxed text-white/50">
                  Every model, the RNN and LSTM included, is written in NumPy and runs on a CPU; a test checks the recurrent maths against PyTorch. {rebound.dataCredit}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <a
                  href={rebound.repo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-md border border-white/20 px-4 text-[14px] text-white transition-colors hover:border-white/50"
                >
                  <GithubIcon size={15} /> Read the code
                </a>
                <a
                  href={rebound.app}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-md border border-white/20 px-4 text-[14px] text-white transition-colors hover:border-white/50"
                >
                  Live app <ExternalLink size={14} aria-hidden="true" />
                </a>
                <Link to="/projects" className="inline-flex min-h-11 items-center gap-2 rounded-md bg-white px-4 text-[14px] font-semibold text-black transition-colors hover:bg-white/85">
                  More projects <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
};
