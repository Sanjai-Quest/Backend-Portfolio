/**
 * REBOUND (F1 post-pit-stop pace prediction). Every number on the case-study
 * page comes from the project's committed reports (reports/final_results.md)
 * or its committed app data, exported by a script and verified against the
 * project's own predictions.
 */

export const rebound = {
  title: "REBOUND",
  kicker: "Formula 1 post-pit-stop pace prediction",
  repo: "https://github.com/Sanjai-Quest/Rebound_F1",
  /** The project's own Streamlit app (Community Cloud: may take a few seconds to wake). */
  app: "https://reboundf1.streamlit.app/",
  path: "/projects/rebound",
  question:
    "After a tyre change, how much faster (or slower) are a driver's first two racing laps than the three clean laps before the stop?",
  answer:
    "A Huber ridge model, frozen before each test season, beat the median baseline on both seasons it had never seen: 2025 and the 2026 season run under new car and tyre rules.",
  tech: ["Python 3.12", "NumPy", "pandas", "matplotlib", "Streamlit", "pytest"],
  dataCredit: "Timing and weather data: TracingInsights (2023–2024 MIT, 2025–2026 Apache-2.0).",
};

/** Headline facts, shown as a timing strip. */
export const reboundStats = [
  { value: 4, label: "Seasons", note: "2023 → 2026" },
  { value: 1419, label: "Pit stops scored", note: "790 dev · 375 · 254" },
  { value: 9, label: "Models", note: "all hand-built in NumPy" },
  { value: 143, label: "Tests", note: "pytest, incl. a PyTorch check" },
];

export type ModelFamily = "linear" | "neural" | "sequence" | "blend" | "baseline";

export interface ModelRow {
  model: string;
  family: ModelFamily;
  mae: number;
  rmse: number;
  bias: number;
}

/** reports/final_results.md §3 (2025, model-v1.1) and §4 (2026, model-v2). */
export const leaderboard: Record<"2025" | "2026", { label: string; n: number; rows: ModelRow[] }> = {
  "2025": {
    label: "2025 backtest · model-v1.1",
    n: 375,
    rows: [
      { model: "Huber ridge", family: "linear", mae: 0.522, rmse: 0.654, bias: -0.066 },
      { model: "MLP", family: "neural", mae: 0.528, rmse: 0.672, bias: -0.125 },
      { model: "BL-RNN", family: "blend", mae: 0.568, rmse: 0.714, bias: -0.013 },
      { model: "BL-E2", family: "blend", mae: 0.569, rmse: 0.711, bias: -0.063 },
      { model: "E1 event ridge", family: "linear", mae: 0.619, rmse: 0.807, bias: -0.09 },
      { model: "E2 event LSTM", family: "sequence", mae: 0.64, rmse: 0.809, bias: -0.06 },
      { model: "RNN V4 rollout", family: "sequence", mae: 0.644, rmse: 0.819, bias: 0.039 },
      { model: "LSTM V4 rollout", family: "sequence", mae: 0.648, rmse: 0.831, bias: 0.096 },
      { model: "B1 median", family: "baseline", mae: 0.664, rmse: 0.834, bias: -0.014 },
    ],
  },
  "2026": {
    label: "2026 final test · model-v2",
    n: 254,
    rows: [
      { model: "MLP", family: "neural", mae: 0.489, rmse: 0.734, bias: 0.023 },
      { model: "Huber ridge", family: "linear", mae: 0.491, rmse: 0.732, bias: 0.009 },
      { model: "BL-RNN", family: "blend", mae: 0.529, rmse: 0.772, bias: 0.087 },
      { model: "BL-E2", family: "blend", mae: 0.532, rmse: 0.782, bias: 0.07 },
      { model: "E1 event ridge", family: "linear", mae: 0.613, rmse: 0.858, bias: 0.072 },
      { model: "RNN V4 rollout", family: "sequence", mae: 0.63, rmse: 0.904, bias: 0.164 },
      { model: "E2 event LSTM", family: "sequence", mae: 0.635, rmse: 0.913, bias: 0.131 },
      { model: "B1 median", family: "baseline", mae: 0.64, rmse: 0.907, bias: 0.172 },
      { model: "LSTM V4 rollout", family: "sequence", mae: 0.641, rmse: 0.912, bias: 0.191 },
    ],
  },
};

export const familyColor: Record<ModelFamily, string> = {
  linear: "#e10600",
  neural: "#ff8a00",
  sequence: "#a970ff",
  blend: "#2fb4ff",
  baseline: "#8a8f98",
};

export const familyLabel: Record<ModelFamily, string> = {
  linear: "Linear",
  neural: "Neural net",
  sequence: "Sequence (RNN/LSTM)",
  blend: "Blend",
  baseline: "Baseline",
};

/** The two official verdicts: Huber ridge vs B1, race-bootstrap 95% CI of the MAE difference. */
export const verdicts = [
  { season: "2025", huber: 0.522, b1: 0.664, diff: -0.142, lo: -0.193, hi: -0.094, n: 375, races: 21 },
  { season: "2026", huber: 0.491, b1: 0.64, diff: -0.149, lo: -0.216, hi: -0.092, n: 254, races: 22 },
];

/** How the result was protected, in order (final_results.md §7). Shown as race-control messages. */
export const raceControl = [
  { tag: "PREREG-2025", tone: "info", text: "Scoring protocol committed and tagged before a single 2025 stop was scored." },
  { tag: "MODEL-V1.1", tone: "info", text: "Nine models frozen. None refit, retuned, reselected or reweighted on 2025." },
  { tag: "SHA-256", tone: "warn", text: "One-shot 2025 predictions and their hash committed before any metric was computed." },
  { tag: "BACKTEST-2025", tone: "ok", text: "Huber ridge 0.522 vs baseline 0.664 s/lap. 95% CI of the gap: −0.193 to −0.094." },
  { tag: "PREREG-2026", tone: "info", text: "2026 protocol pushed before the 2026 data was even downloaded." },
  { tag: "FINAL-2026", tone: "ok", text: "New cars, new tyres, unseen season: 0.491 vs 0.640 s/lap. CI −0.216 to −0.092." },
] as const;

/** Why the sequence models lost (final_results.md §6). */
export const stewards = [
  {
    title: "They hug the average",
    finding: "Prediction spread 0.10–0.23 s/lap against a real spread of 0.83.",
    body: "The RNN and LSTM barely move away from the median, so they can't call a big gain or a big loss. Huber ridge's predictions spread at least twice as wide (0.41), and follow reality about three times better (r 0.65 vs 0.18–0.33).",
  },
  {
    title: "More data didn't help them",
    finding: "75% → 100% of training races: Huber 0.527 → 0.518, RNN flat at ~0.62.",
    body: "The feature models kept improving with more races while the sequence models stayed flat, so data size alone doesn't explain the gap.",
  },
  {
    title: "Rollouts compound error",
    finding: "Step-1 MAE 0.715 → step-2 MAE 0.856 s/lap on 2024.",
    body: "Predicting lap two from a predicted lap one adds error. The signal lives in the old-stint pace summary, which the linear model gets directly.",
  },
];

/** Plain-English names for the model's 41 inputs (38 features + 3 missing-value flags). */
export const featureLabel: Record<string, string> = {
  old_compound_ord: "Old tyre compound",
  new_compound_ord: "New tyre compound",
  compound_step: "Compound step (softer/harder)",
  old_is_soft: "Old tyre: soft",
  old_is_medium: "Old tyre: medium",
  old_is_hard: "Old tyre: hard",
  new_is_soft: "New tyre: soft",
  new_is_medium: "New tyre: medium",
  new_is_hard: "New tyre: hard",
  old_tyre_age: "Old tyre age (laps)",
  replacement_tyre_age: "New tyre age",
  new_tyre_fresh: "New tyre is fresh",
  same_compound: "Same compound again",
  previous_lap_1: "Last lap before the stop",
  previous_lap_2: "2nd-last lap before the stop",
  previous_lap_3: "3rd-last lap before the stop",
  previous_mean_pace: "Pre-stop pace (3-lap mean)",
  previous_std: "Pre-stop lap scatter",
  previous_slope: "Pre-stop lap trend",
  old_stint_clean_laps: "Clean laps in old stint",
  stint_best_clean_lap: "Best lap of old stint",
  stint_loss_s: "Time lost vs stint best",
  old_stint_deg_slope_s_per_lap: "Old-stint tyre degradation",
  pit_lane_time_s: "Pit lane time",
  out_lap_time_s: "Out-lap time",
  out_lap_vs_prev_mean_s: "Out-lap vs pre-stop pace",
  pit_window_yellow: "Yellow flag in pit window",
  pit_in_lap: "Pit-in lap",
  position_at_outlap: "Position after the stop",
  gap_ahead_at_outlap_s: "Gap to car ahead",
  race_ctx_n: "Earlier stops this race",
  race_ctx_median_delta: "This race's median gain so far",
  circuit_prior_n: "Past stops at this circuit",
  circuit_prior_median_delta: "Circuit's typical gain",
  track_temp: "Track temperature",
  air_temp: "Air temperature",
  humidity: "Humidity",
  track_temp_change_5: "Track temp change (5 min)",
  race_ctx_median_delta__missing: "No earlier stops this race",
  circuit_prior_n__missing: "No circuit history",
  circuit_prior_median_delta__missing: "No circuit history",
};

export const COMPOUNDS = ["SOFT", "MEDIUM", "HARD"] as const;
export type Compound = (typeof COMPOUNDS)[number];

export const tyre: Record<string, { color: string; letter: string; name: string }> = {
  SOFT: { color: "#ff2d2d", letter: "S", name: "Soft" },
  MEDIUM: { color: "#ffd21f", letter: "M", name: "Medium" },
  HARD: { color: "#f2f2f2", letter: "H", name: "Hard" },
  INTERMEDIATE: { color: "#3ad15b", letter: "I", name: "Intermediate" },
  WET: { color: "#2f8cff", letter: "W", name: "Wet" },
};

/** Team colours used by the REBOUND app (app/team_colors.json). */
export const teamColors: Record<string, string> = {
  Alpine: "#38B6FF",
  "Aston Martin": "#00665E",
  Audi: "#E10600",
  Cadillac: "#D6D6D6",
  Ferrari: "#DC0000",
  "Haas F1 Team": "#F0F0F0",
  "Kick Sauber": "#22C55E",
  McLaren: "#FF8000",
  Mercedes: "#00D2BE",
  RB: "#6692FF",
  "Racing Bulls": "#6692FF",
  "Red Bull Racing": "#1E41FF",
  Williams: "#005AFF",
};
