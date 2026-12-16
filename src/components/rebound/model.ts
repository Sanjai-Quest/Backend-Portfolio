/**
 * The frozen REBOUND Huber ridge (model-v2), running in the browser.
 *
 * It is a linear model, so inference is: fill missing inputs with the training
 * medians, add three "was missing" flags, standardise with the training means
 * and standard deviations, then take a dot product with the coefficients. The
 * export script checked this against the project's committed predictions on all
 * 254 stops from 2026 (largest difference 9e-16 s/lap).
 */

export interface FrozenModel {
  name: string;
  inputs: string[];
  indicators: string[];
  outputs: string[];
  medians: number[];
  means: number[];
  stds: number[];
  intercept: number;
  coef: number[];
}

export interface Stop {
  id: string;
  race: string;
  driver: string;
  team: string;
  lap: number;
  old: string;
  new: string;
  age: number;
  actual: number;
  pred: number;
  b1: number;
  /** Raw inputs in `inputs` order; null where the value was missing. */
  x: (number | null)[];
}

export interface FeaturedStop {
  id: string;
  season: string;
  key: string;
  label: string;
  race: string;
  driver: string;
  team: string;
  pitIn: number;
  old: string;
  new: string;
  age: number;
  actual: number;
  preds: Record<string, number>;
  /** [lap number, offset from pit-in, lap time s, compound, role] */
  laps: [number, number, number, string, string][];
}

const ORDER: Record<string, number> = { SOFT: 0, MEDIUM: 1, HARD: 2 };
const NAMES = ["SOFT", "MEDIUM", "HARD"];

export interface WhatIf {
  newCompound: string;
  oldTyreAge: number;
  trackTemp: number | null;
}

export function realSettings(model: FrozenModel, stop: Stop): WhatIf {
  const at = (k: string) => stop.x[model.inputs.indexOf(k)];
  return {
    newCompound: NAMES[Math.round(at("new_compound_ord") ?? 1)] ?? "MEDIUM",
    oldTyreAge: Math.round(at("old_tyre_age") ?? stop.age),
    trackTemp: at("track_temp"),
  };
}

/** Mirrors app/what_if.py: change the replacement compound, old tyre age and track temperature. */
export function applyWhatIf(model: FrozenModel, stop: Stop, w: WhatIf): (number | null)[] {
  const x = stop.x.slice();
  const set = (k: string, v: number) => {
    x[model.inputs.indexOf(k)] = v;
  };
  const oldOrder = Math.round(stop.x[model.inputs.indexOf("old_compound_ord")] ?? 1);
  const newOrder = ORDER[w.newCompound];
  set("old_tyre_age", w.oldTyreAge);
  set("new_compound_ord", newOrder);
  set("compound_step", newOrder - oldOrder);
  set("new_is_soft", w.newCompound === "SOFT" ? 1 : 0);
  set("new_is_medium", w.newCompound === "MEDIUM" ? 1 : 0);
  set("new_is_hard", w.newCompound === "HARD" ? 1 : 0);
  set("same_compound", w.newCompound === NAMES[oldOrder] ? 1 : 0);
  if (w.trackTemp !== null) set("track_temp", w.trackTemp);
  return x;
}

export interface Prediction {
  value: number;
  /** Every input's signed contribution in s/lap, largest first. */
  contributions: { feature: string; value: number }[];
}

export function predict(model: FrozenModel, raw: (number | null)[]): Prediction {
  const filled = raw.map((v, i) => (v === null || !Number.isFinite(v) ? model.medians[i] : v));
  const flags = model.indicators.map((k) => {
    const v = raw[model.inputs.indexOf(k)];
    return v === null || !Number.isFinite(v) ? 1 : 0;
  });
  const row = [...filled, ...flags];
  let value = model.intercept;
  const contributions = row.map((v, i) => {
    const c = ((v - model.means[i]) / model.stds[i]) * model.coef[i];
    value += c;
    return { feature: model.outputs[i], value: c };
  });
  contributions.sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  return { value, contributions };
}

let cache: Promise<{ model: FrozenModel; stops: Stop[] }> | null = null;

/** Loaded on demand (about 25 KB gzipped), only when the pit wall scrolls into view. */
export function loadPitWall() {
  cache ??= Promise.all([
    fetch("/data/rebound/model.json").then((r) => r.json() as Promise<FrozenModel>),
    fetch("/data/rebound/stops2026.json").then((r) => r.json() as Promise<Stop[]>),
  ]).then(([model, stops]) => ({ model, stops }));
  cache.catch(() => {
    cache = null;
  });
  return cache;
}

let featuredCache: Promise<FeaturedStop[]> | null = null;
export function loadFeatured() {
  featuredCache ??= fetch("/data/rebound/featured.json").then((r) => r.json() as Promise<FeaturedStop[]>);
  featuredCache.catch(() => {
    featuredCache = null;
  });
  return featuredCache;
}
