import React, { useEffect, useMemo, useRef, useState } from "react";
import { tyre } from "../../data/rebound";
import { useInView } from "../../hooks/motion";
import { Odometer } from "../fx/Odometer";
import { loadFeatured, type FeaturedStop } from "./model";

const MODELS = [
  { key: "huber_ridge", label: "Huber ridge", color: "#e10600" },
  { key: "mlp", label: "MLP", color: "#ff8a00" },
  { key: "lstm_v4", label: "LSTM V4", color: "#a970ff" },
  { key: "rnn_v4", label: "RNN V4", color: "#c9a6ff" },
  { key: "b1", label: "B1 median", color: "#8a8f98" },
] as const;

const CAPTION: Record<string, string> = {
  spot_on: "The model called this one almost to the hundredth.",
  big_miss: "The biggest miss of the season: something the inputs at the out-lap couldn't see.",
  lstm_disagreement: "Where the linear model and the LSTM disagree most. Switch models and compare.",
  typical: "An ordinary stop with an ordinary error.",
};

const fmt = (v: number) => `${v < 0 ? "−" : "+"}${Math.abs(v).toFixed(2)}`;

const W = 720;
const H = 300;
const PAD = { l: 52, r: 18, t: 26, b: 36 };

export const StintTrace: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, rootMargin: "300px" });
  const [stops, setStops] = useState<FeaturedStop[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [season, setSeason] = useState("2026");
  const [key, setKey] = useState("lstm_disagreement");
  const [model, setModel] = useState<(typeof MODELS)[number]["key"]>("huber_ridge");

  useEffect(() => {
    if (!inView) return;
    loadFeatured().then(setStops, () => setFailed(true));
  }, [inView]);

  const stop = stops?.find((s) => s.season === season && s.key === key) ?? null;
  const picks = stops?.filter((s) => s.season === season) ?? [];
  const m = MODELS.find((x) => x.key === model)!;

  const g = useMemo(() => {
    if (!stop) return null;
    const pre = stop.laps.filter((l) => l[4] === "pre_window");
    const tgt = stop.laps.filter((l) => l[4] === "target");
    const preMean = pre.reduce((a, l) => a + l[2], 0) / pre.length;
    const postMean = tgt.reduce((a, l) => a + l[2], 0) / tgt.length;
    const racing = stop.laps.filter((l) => l[4] === "history" || l[4] === "pre_window" || l[4] === "target");
    const times = racing.map((l) => l[2]).concat(preMean + stop.preds[model]);
    const yMin = Math.min(...times) - 0.6;
    const yMax = Math.max(...times) + 0.6;
    const offs = stop.laps.map((l) => l[1]);
    const xMin = Math.min(...offs) - 0.5;
    const xMax = Math.max(...offs) + 0.5;
    const x = (o: number) => PAD.l + ((o - xMin) / (xMax - xMin)) * (W - PAD.l - PAD.r);
    const y = (t: number) => PAD.t + (1 - (Math.min(yMax, Math.max(yMin, t)) - yMin) / (yMax - yMin)) * (H - PAD.t - PAD.b);
    const ticks: number[] = [];
    const step = yMax - yMin > 6 ? 2 : yMax - yMin > 3 ? 1 : 0.5;
    for (let t = Math.ceil(yMin / step) * step; t <= yMax; t += step) ticks.push(t);
    return { pre, tgt, preMean, postMean, x, y, ticks, yMax, preStart: pre[0][1], tgtStart: tgt[0][1], tgtEnd: tgt[tgt.length - 1][1] };
  }, [stop, model]);

  const pred = stop ? stop.preds[model] : 0;
  const err = stop ? Math.abs(pred - stop.actual) : 0;

  return (
    <div ref={ref} className="f1-panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 md:px-5">
        <span className="f1-label text-white/80">Stint replay · real lap times</span>
        <div role="radiogroup" aria-label="Season" className="flex rounded-lg bg-black/50 p-1">
          {["2025", "2026"].map((s) => (
            <button
              key={s}
              role="radio"
              aria-checked={season === s}
              onClick={() => setSeason(s)}
              className={`f1-label min-h-9 rounded-md px-3 transition-colors ${season === s ? "bg-[var(--f1-red)] text-white" : "text-white/55 hover:text-white"}`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-px bg-white/10 sm:grid-cols-4" role="radiogroup" aria-label="Featured stop">
        {(picks.length ? picks : Array.from({ length: 4 }, () => null)).map((s, i) =>
          s ? (
            <button
              key={s.id}
              role="radio"
              aria-checked={key === s.key}
              onClick={() => setKey(s.key)}
              className={`min-h-16 px-4 py-3 text-left transition-colors ${key === s.key ? "bg-[#1a1b20]" : "bg-[#101114] hover:bg-[#16171b]"}`}
            >
              <span className={`f1-label block text-[10px] ${key === s.key ? "text-[var(--f1-red)]" : "text-white/45"}`}>{s.label}</span>
              <span className="mt-1 block truncate text-[13.5px] text-white/85">
                <b className="font-semibold text-white">{s.driver}</b> · {s.race.replace(" Grand Prix", " GP")}
              </span>
            </button>
          ) : (
            <span key={i} className="min-h-16 bg-[#101114]" />
          ),
        )}
      </div>

      <div className="p-4 md:p-5">
        {failed && <p className="font-mono text-sm text-white/60">Couldn't load the lap data. Refresh to try again.</p>}
        {stop && g ? (
          <>
            <p className="text-[14.5px] leading-relaxed text-white/70">{CAPTION[stop.key]}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11.5px] text-white/55">
              <span>
                {stop.driver} · {stop.team} · {stop.season} {stop.race}
              </span>
              <span className="inline-flex items-center gap-1.5">
                pit lap {stop.pitIn} ·
                <TyreDot c={stop.old} /> {stop.age} laps old →
                <TyreDot c={stop.new} /> new
              </span>
            </div>

            <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 w-full" role="img" aria-label={`Lap times around ${stop.driver}'s stop. Actual change ${fmt(stop.actual)} s per lap; ${m.label} predicted ${fmt(pred)}.`}>
              {g.ticks.map((t) => (
                <g key={t}>
                  <line x1={PAD.l} x2={W - PAD.r} y1={g.y(t)} y2={g.y(t)} stroke="rgb(255 255 255 / 0.06)" />
                  <text x={PAD.l - 8} y={g.y(t) + 3.5} textAnchor="end" className="fill-white/40 font-mono text-[10px]">
                    {t.toFixed(step(g.ticks))}
                  </text>
                </g>
              ))}
              <text x={PAD.l - 8} y={14} textAnchor="end" className="fill-white/40 font-mono text-[10px]">
                lap s
              </text>

              {/* Pit window band. */}
              <rect x={g.x(-0.5)} y={PAD.t} width={g.x(1.5) - g.x(-0.5)} height={H - PAD.t - PAD.b} fill="rgb(225 6 0 / 0.08)" />
              <text x={g.x(0.5)} y={PAD.t + 12} textAnchor="middle" className="f1-label fill-[#ff4a3d] text-[10px]">
                PIT
              </text>

              {/* Pre-stop mean and the change, actual vs predicted. */}
              <line x1={g.x(g.preStart - 0.3)} x2={g.x(g.tgtEnd + 0.4)} y1={g.y(g.preMean)} y2={g.y(g.preMean)} stroke="rgb(255 255 255 / 0.35)" strokeDasharray="3 5" />
              <line x1={g.x(g.tgtStart - 0.35)} x2={g.x(g.tgtEnd + 0.35)} y1={g.y(g.postMean)} y2={g.y(g.postMean)} stroke="#fff" strokeWidth={2} />
              <line
                x1={g.x(g.tgtStart - 0.35)}
                x2={g.x(g.tgtEnd + 0.35)}
                y1={g.y(g.preMean + pred)}
                y2={g.y(g.preMean + pred)}
                stroke={m.color}
                strokeWidth={2.5}
                strokeDasharray="7 5"
                style={{ transition: "all 0.5s cubic-bezier(0.16,1,0.3,1)" }}
              />

              {/* Lap trace. */}
              <polyline
                fill="none"
                stroke="rgb(255 255 255 / 0.22)"
                strokeWidth={1.2}
                points={stop.laps.map((l) => `${g.x(l[1])},${g.y(l[2])}`).join(" ")}
              />
              {stop.laps.map((l) => {
                const off = l[2] > g.yMax;
                return (
                  <g key={l[0]}>
                    <circle cx={g.x(l[1])} cy={g.y(l[2])} r={l[4] === "target" || l[4] === "pre_window" ? 5.5 : 4} fill="#0c0d0f" stroke={tyre[l[3]]?.color ?? "#999"} strokeWidth={2} opacity={l[4] === "history" ? 0.55 : 1} />
                    {off && (
                      <text x={g.x(l[1])} y={g.y(l[2]) - 9} textAnchor="middle" className="fill-white/50 font-mono text-[9.5px]">
                        {l[2].toFixed(1)}↑
                      </text>
                    )}
                    <text x={g.x(l[1])} y={H - 14} textAnchor="middle" className={`font-mono text-[10px] ${l[4] === "target" ? "fill-white" : "fill-white/35"}`}>
                      {l[4] === "in_lap" ? "IN" : l[4] === "out_lap" ? "OUT" : l[0]}
                    </text>
                  </g>
                );
              })}
              <text x={g.x(g.preStart - 0.3)} y={g.y(g.preMean) - 8} className="fill-white/55 font-mono text-[10px]">
                3-lap pace before
              </text>
            </svg>

            <div className="mt-2 flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Model">
              {MODELS.map((x) => (
                <button
                  key={x.key}
                  role="radio"
                  aria-checked={model === x.key}
                  onClick={() => setModel(x.key)}
                  className={`inline-flex min-h-9 items-center gap-2 rounded-md border px-3 font-mono text-[12px] transition-colors ${
                    model === x.key ? "border-white/30 bg-white/10 text-white" : "border-white/10 text-white/55 hover:text-white"
                  }`}
                >
                  <span className="h-[3px] w-4 rounded-full" style={{ background: x.color }} aria-hidden="true" />
                  {x.label}
                </button>
              ))}
            </div>

            <dl className="mt-5 grid grid-cols-3 gap-px overflow-hidden rounded-lg bg-white/10">
              {[
                { k: "Actual", v: fmt(stop.actual), c: "text-white" },
                { k: m.label, v: fmt(pred), c: "", color: m.color },
                { k: "Miss", v: err.toFixed(2), c: err < 0.25 ? "text-[var(--f1-green)]" : err < 0.6 ? "text-[var(--f1-yellow)]" : "text-[#ff4a3d]" },
              ].map((d) => (
                <div key={d.k} className="bg-[#101114] px-3 py-3 md:px-4">
                  <dt className="f1-label truncate text-[10px] text-white/45">{d.k}</dt>
                  <dd className={`mt-1 font-mono text-xl font-bold md:text-2xl ${d.c}`} style={d.color ? { color: d.color } : undefined}>
                    <Odometer value={d.v} />
                    <span className="ml-1 text-[11px] font-normal text-white/40">s/lap</span>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 font-mono text-[11px] text-white/40">Negative means faster after the stop. White line: what really happened. Dashed: the model's call.</p>
          </>
        ) : (
          !failed && <div className="h-[380px] animate-pulse rounded-lg bg-white/[0.03]" role="status" aria-label="Loading lap data" />
        )}
      </div>
    </div>
  );
};

function step(ticks: number[]) {
  return ticks.length > 1 && ticks[1] - ticks[0] < 1 ? 1 : 0;
}

export const TyreDot: React.FC<{ c: string; size?: number }> = ({ c, size = 14 }) => {
  const t = tyre[c] ?? { color: "#999", letter: "?", name: c };
  return (
    <span
      title={`${t.name} tyre`}
      className="inline-grid shrink-0 place-items-center rounded-full bg-[#0c0d0f] font-mono font-bold leading-none"
      style={{ width: size, height: size, boxShadow: `inset 0 0 0 ${Math.max(2, size / 7)}px ${t.color}`, color: t.color, fontSize: size * 0.48 }}
    >
      {t.letter}
    </span>
  );
};
