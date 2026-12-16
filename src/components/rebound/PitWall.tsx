import React, { useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { COMPOUNDS, featureLabel, tyre } from "../../data/rebound";
import { useInView } from "../../hooks/motion";
import { Odometer } from "../fx/Odometer";
import { applyWhatIf, loadPitWall, predict, realSettings, type FrozenModel, type Stop, type WhatIf } from "./model";
import { TyreDot } from "./StintTrace";

const DEFAULT_STOP = "2026_hungarian_grand_prix_ALO_pit_34_35";

const signed = (v: number, d = 2) => `${v < 0 ? "−" : "+"}${Math.abs(v).toFixed(d)}`;

/**
 * "Box, box": pick a real 2026 stop, change the tyre call, and the frozen
 * model-v2 Huber ridge re-predicts in the browser, with the five inputs that
 * moved the prediction most.
 */
export const PitWall: React.FC<{ teams: Record<string, string> }> = ({ teams }) => {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, rootMargin: "400px" });
  const [data, setData] = useState<{ model: FrozenModel; stops: Stop[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const [stopId, setStopId] = useState(DEFAULT_STOP);
  const [w, setW] = useState<WhatIf | null>(null);

  useEffect(() => {
    if (!inView) return;
    loadPitWall().then(setData, () => setFailed(true));
  }, [inView]);

  const stop = data?.stops.find((s) => s.id === stopId) ?? data?.stops[0] ?? null;
  const real = data && stop ? realSettings(data.model, stop) : null;
  const settings = w ?? real;

  const races = useMemo(() => {
    const m = new Map<string, Stop[]>();
    data?.stops.forEach((s) => m.set(s.race, [...(m.get(s.race) ?? []), s]));
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [data]);

  const result = useMemo(() => (data && stop && settings ? predict(data.model, applyWhatIf(data.model, stop, settings)) : null), [data, stop, settings]);

  const changed =
    !!real && !!settings && (settings.newCompound !== real.newCompound || settings.oldTyreAge !== real.oldTyreAge || settings.trackTemp !== real.trackTemp);

  const pickStop = (id: string) => {
    setStopId(id);
    setW(null);
  };
  const race = stop?.race ?? "";
  const driversInRace = races.find(([r]) => r === race)?.[1] ?? [];
  const maxContribution = result ? Math.max(0.05, ...result.contributions.slice(0, 5).map((c) => Math.abs(c.value))) : 1;

  return (
    <div ref={ref} className="f1-panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 md:px-5">
        <span className="inline-flex items-center gap-2.5">
          <span className="relative flex h-2 w-2" aria-hidden="true">
            <span className="absolute inset-0 animate-ping rounded-full bg-[var(--f1-red)] opacity-60" />
            <span className="relative h-2 w-2 rounded-full bg-[var(--f1-red)]" />
          </span>
          <span className="f1-label text-white/80">Pit wall · model-v2 Huber ridge, live in your browser</span>
        </span>
        <span className="font-mono text-[11px] text-white/40">254 real stops from 2026</span>
      </div>

      {failed && <p className="p-5 font-mono text-sm text-white/60">Couldn't load the model. Refresh to try again.</p>}

      {!data || !stop || !settings || !result || !real ? (
        !failed && <div className="m-5 h-[460px] animate-pulse rounded-lg bg-white/[0.03]" role="status" aria-label="Loading the model" />
      ) : (
        <div className="grid lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          {/* Controls */}
          <div className="border-b border-white/10 p-4 md:p-5 lg:border-b-0 lg:border-r">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="f1-label text-[10px] text-white/45">Grand Prix</span>
                <select
                  value={race}
                  onChange={(e) => pickStop(races.find(([r]) => r === e.target.value)![1][0].id)}
                  className="mt-1.5 block min-h-11 w-full rounded-md border border-white/10 bg-black/40 px-3 text-[14px] text-white"
                >
                  {races.map(([r, list]) => (
                    <option key={r} value={r}>
                      {r} ({list.length})
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="f1-label text-[10px] text-white/45">Driver · pit lap</span>
                <select
                  value={stop.id}
                  onChange={(e) => pickStop(e.target.value)}
                  className="mt-1.5 block min-h-11 w-full rounded-md border border-white/10 bg-black/40 px-3 text-[14px] text-white"
                >
                  {driversInRace.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.driver} · lap {s.lap} · {tyre[s.old]?.letter}→{tyre[s.new]?.letter}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="mt-4 flex items-center gap-3 rounded-md bg-black/35 px-3 py-2.5">
              <span className="f1-skew h-8 w-1.5 rounded-[1px]" style={{ background: teams[stop.team] ?? "#888" }} aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block font-display text-lg font-semibold uppercase italic leading-tight text-white">{stop.driver}</span>
                <span className="block truncate font-mono text-[11px] text-white/45">{stop.team}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11.5px] text-white/60">
                <TyreDot c={stop.old} size={18} /> → <TyreDot c={real.newCompound} size={18} />
              </span>
            </div>

            <fieldset className="mt-6">
              <legend className="f1-label text-[10px] text-white/45">Fit which tyre?</legend>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {COMPOUNDS.map((c) => {
                  const on = settings.newCompound === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setW({ ...settings, newCompound: c })}
                      className={`flex min-h-14 items-center justify-center gap-2 rounded-md border text-[13px] font-semibold uppercase transition-colors ${
                        on ? "border-white/40 bg-white/10 text-white" : "border-white/10 text-white/55 hover:border-white/25 hover:text-white"
                      }`}
                    >
                      <TyreDot c={c} size={22} />
                      {tyre[c].name}
                      {real.newCompound === c && <span className="font-mono text-[9.5px] font-normal normal-case text-white/40 max-sm:hidden">real</span>}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <Slider
              label="Old tyre age"
              unit="laps"
              min={1}
              max={60}
              value={settings.oldTyreAge}
              real={real.oldTyreAge}
              onChange={(v) => setW({ ...settings, oldTyreAge: v })}
            />
            {settings.trackTemp !== null && real.trackTemp !== null && (
              <Slider
                label="Track temperature"
                unit="°C"
                min={15}
                max={60}
                step={0.5}
                value={settings.trackTemp}
                real={real.trackTemp}
                onChange={(v) => setW({ ...settings, trackTemp: v })}
              />
            )}

            <button
              type="button"
              onClick={() => setW(null)}
              disabled={!changed}
              className="mt-6 inline-flex min-h-10 items-center gap-2 rounded-md border border-white/10 px-3 font-mono text-[12px] text-white/70 transition-colors hover:text-white disabled:opacity-35"
            >
              <RotateCcw size={13} aria-hidden="true" /> Back to the real call
            </button>
          </div>

          {/* Readout */}
          <div className="p-4 md:p-5" aria-live="polite">
            <p className="f1-label text-[10px] text-white/45">Predicted change, first two laps after the stop</p>
            <p className={`mt-2 font-mono text-[3.2rem] font-bold leading-none md:text-[4rem] ${result.value < 0 ? "text-[var(--f1-green)]" : "text-[#ff4a3d]"}`}>
              <Odometer value={signed(result.value, 3)} />
              <span className="ml-2 text-base font-normal text-white/45">s/lap</span>
            </p>
            <p className="mt-2 text-[14.5px] text-white/65">
              {result.value < 0 ? "Faster" : "Slower"} than the three laps before the stop by about{" "}
              <b className="text-white">{Math.abs(result.value * 2).toFixed(2)} s</b> over those two laps.
            </p>

            <div className="mt-5 rounded-md border border-white/10 bg-black/30 p-3">
              {changed ? (
                <p className="font-mono text-[12px] leading-relaxed text-white/60">
                  What-if. The real call ({tyre[real.newCompound].name}, {real.oldTyreAge} laps) predicted{" "}
                  <span className="text-white">{signed(stop.pred, 3)}</span>; this change moves it by{" "}
                  <span className="text-white">{signed(result.value - stop.pred, 3)}</span> s/lap. No real outcome exists for a what-if.
                </p>
              ) : (
                <p className="font-mono text-[12px] leading-relaxed text-white/60">
                  What really happened: <span className="text-white">{signed(stop.actual, 3)}</span> s/lap. Model miss{" "}
                  <span className={Math.abs(stop.actual - result.value) < 0.5 ? "text-[var(--f1-green)]" : "text-[var(--f1-yellow)]"}>
                    {Math.abs(stop.actual - result.value).toFixed(3)}
                  </span>
                  ; the median baseline would have missed by {Math.abs(stop.actual - stop.b1).toFixed(3)}.
                </p>
              )}
            </div>

            <p className="f1-label mt-6 text-[10px] text-white/45">What moved the prediction most</p>
            <ul className="mt-2 space-y-2">
              {result.contributions.slice(0, 5).map((c) => (
                <li key={c.feature} className="grid grid-cols-[minmax(0,1fr)_4.2rem] items-center gap-3">
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] text-white/80">{featureLabel[c.feature] ?? c.feature}</span>
                    <span className="relative mt-1 block h-1.5 rounded-full bg-white/[0.06]">
                      <span
                        className="absolute top-0 h-full rounded-full transition-all duration-500"
                        style={{
                          left: c.value < 0 ? `${50 - (Math.abs(c.value) / maxContribution) * 50}%` : "50%",
                          width: `${(Math.abs(c.value) / maxContribution) * 50}%`,
                          background: c.value < 0 ? "var(--f1-green)" : "#ff4a3d",
                        }}
                      />
                      <span className="absolute left-1/2 top-[-3px] h-[12px] w-px bg-white/25" />
                    </span>
                  </span>
                  <span className={`tabular text-right font-mono text-[12.5px] ${c.value < 0 ? "text-[var(--f1-green)]" : "text-[#ff4a3d]"}`}>{signed(c.value)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 font-mono text-[10.5px] leading-relaxed text-white/35">
              Green pushes toward a faster stop, red toward a slower one. The model is linear: a starting point of {signed(data.model.intercept)} s/lap plus all 41
              contributions adds up exactly to the prediction.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

const Slider: React.FC<{
  label: string;
  unit: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  real: number;
  onChange: (v: number) => void;
}> = ({ label, unit, min, max, step = 1, value, real, onChange }) => {
  const id = `slider-${label.replace(/\W+/g, "-").toLowerCase()}`;
  const pct = ((value - min) / (max - min)) * 100;
  const realPct = ((Math.min(max, Math.max(min, real)) - min) / (max - min)) * 100;
  return (
    <div className="mt-6">
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="f1-label text-[10px] text-white/45">
          {label}
        </label>
        <span className="tabular font-mono text-[14px] font-bold text-white">
          {step < 1 ? value.toFixed(1) : value} <span className="text-[11px] font-normal text-white/45">{unit}</span>
        </span>
      </div>
      <div className="relative mt-2">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="f1-range w-full"
          style={{ ["--pct" as string]: `${pct}%` }}
        />
        <span className="pointer-events-none absolute -bottom-3.5 font-mono text-[9.5px] text-white/35" style={{ left: `calc(${realPct}% - 10px)` }} aria-hidden="true">
          ▲ real
        </span>
      </div>
    </div>
  );
};
