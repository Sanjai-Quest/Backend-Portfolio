import React, { useState } from "react";
import { Camera, Fingerprint, Gauge, Network, Play, Receipt, RotateCcw, Server, Store, Truck } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "../ui/primitives";
import { LogStream, Segmented, SimFrame, Stage, StageNode, StatGrid, Wire } from "../lab/kit";
import { useSim } from "../lab/useSim";

type P = [number, number];
const PORTAL: P = [8, 46];
const API: P = [24, 46];
const TOPIC: P = [42, 46];
const FAN_IN: P = [53, 46];
const DET_X = 64;
const MERGE_X = 76;
const AGG: P = [89, 46];
const ROWS = [10, 28, 46, 64, 82];
const RETURN_Y = 96;

type Profile = "genuine" | "suspicious" | "ring";

interface Detector {
  id: string;
  label: string;
  sub: string;
  icon: LucideIcon;
  weight: number;
  range: Record<Profile, [number, number]>;
  reason: Record<Profile, string>;
}

/** Five parallel detectors. Weights and score ranges are illustrative. */
const DETECTORS: Detector[] = [
  {
    id: "image",
    label: "Image",
    sub: "EXIF · ELA · pHash",
    icon: Camera,
    weight: 0.25,
    range: { genuine: [6, 16], suspicious: [72, 90], ring: [34, 48] },
    reason: {
      genuine: "EXIF intact, ELA clean, photo is unique",
      suspicious: "ELA shows an edited region; pHash matches a stock photo",
      ring: "pHash near-duplicate of another account's claim",
    },
  },
  {
    id: "receipt",
    label: "Receipt",
    sub: "OCR",
    icon: Receipt,
    weight: 0.2,
    range: { genuine: [4, 14], suspicious: [56, 74], ring: [28, 42] },
    reason: {
      genuine: "OCR total and SKU match the order",
      suspicious: "OCR total does not match the order total",
      ring: "same receipt template seen on 3 claims",
    },
  },
  {
    id: "carrier",
    label: "Carrier",
    sub: "delivery record",
    icon: Truck,
    weight: 0.15,
    range: { genuine: [3, 10], suspicious: [22, 38], ring: [62, 80] },
    reason: {
      genuine: "delivered, no anomaly",
      suspicious: "delivered on time, minor scan gap",
      ring: "delivered to an address shared by other claimants",
    },
  },
  {
    id: "behavior",
    label: "Behavioral",
    sub: "history · velocity",
    icon: Fingerprint,
    weight: 0.2,
    range: { genuine: [8, 20], suspicious: [52, 70], ring: [58, 72] },
    reason: {
      genuine: "first return in over a year",
      suspicious: "4 high-value returns in 30 days",
      ring: "account created 9 days ago",
    },
  },
  {
    id: "graph",
    label: "Graph",
    sub: "NetworkX rings",
    icon: Network,
    weight: 0.2,
    range: { genuine: [2, 9], suspicious: [14, 28], ring: [86, 96] },
    reason: {
      genuine: "no links to other accounts",
      suspicious: "one weak link (same city)",
      ring: "ring of 5 accounts via shared device and address",
    },
  },
];

type ClaimState = "IDLE" | "SUBMITTED" | "ANALYZING" | "SCORED" | "APPROVED" | "EVIDENCE_REQUESTED" | "MANUAL_REVIEW";

const HIGH = { tier: "HIGH", state: "MANUAL_REVIEW" as const, tone: "text-err", bar: "bg-err" };
type Tier = { tier: string; state: ClaimState; tone: string; bar: string };

const tierOf = (score: number): Tier =>
  score >= 65
    ? HIGH
    : score >= 35
      ? { tier: "MEDIUM", state: "EVIDENCE_REQUESTED" as const, tone: "text-warn", bar: "bg-warn" }
      : { tier: "LOW", state: "APPROVED" as const, tone: "text-ok", bar: "bg-ok" };

const rand = ([lo, hi]: [number, number]) => Math.round(lo + Math.random() * (hi - lo));

export const ClaimStreamSim: React.FC = () => {
  const { busy, logs, setLogs, log, sleep, send, packets, landed, run } = useSim();
  const [profile, setProfile] = useState<Profile>("suspicious");
  const [active, setActive] = useState<Set<string>>(new Set());
  const [scores, setScores] = useState<Record<string, number | null>>({});
  const [final, setFinal] = useState<number | null>(null);
  const [tier, setTier] = useState<Tier | null>(null);
  const [claimState, setClaimState] = useState<ClaimState>("IDLE");
  const [offset, setOffset] = useState(0);
  const [timing, setTiming] = useState<{ wall: number; seq: number } | null>(null);
  const [claims, setClaims] = useState(0);

  const on = (...ids: string[]) => setActive(new Set(ids));
  const route = async (points: P[], tone: string, speed = 1) => {
    for (let i = 0; i < points.length - 1; i++) {
      const [a, b] = [points[i], points[i + 1]];
      await send(a, b, tone, Math.max(0.2, (Math.hypot(b[0] - a[0], b[1] - a[1]) / 40) * speed));
    }
  };

  const submit = () =>
    run(async () => {
      const claimId = 4800 + claims + 1;
      setClaims((c) => c + 1);
      setScores({});
      setFinal(null);
      setTier(null);
      setTiming(null);

      setClaimState("SUBMITTED");
      on("portal");
      log("INFO", `portal → POST /api/returns  claim #${claimId} (photo, receipt, order ref)`);
      await route([PORTAL, API], "bg-accent text-accent");
      on("api");
      log("INFO", `return-api → state SUBMITTED → produce ReturnRequested to topic return.claims`);
      await route([API, TOPIC], "bg-accent text-accent");
      const off = offset;
      setOffset((o) => o + 1);
      on("topic");
      setClaimState("ANALYZING");
      log("INFO", `redpanda → return.claims @ offset ${off} · fan-out to 5 independent subscribers`);
      await sleep(250);

      // Fan out — every detector consumes the same event at the same time.
      const durations = DETECTORS.map(() => 450 + Math.round(Math.random() * 900));
      const results = DETECTORS.map((d) => rand(d.range[profile]));
      on("topic", ...DETECTORS.map((d) => d.id));
      await Promise.all(
        DETECTORS.map(async (d, i) => {
          await route([FAN_IN, [FAN_IN[0], ROWS[i]], [DET_X - 6, ROWS[i]]], "bg-async text-async", 0.7);
          await sleep(durations[i]);
          setScores((s) => ({ ...s, [d.id]: results[i] }));
          log(results[i] >= 50 ? "WARN" : "OK", `${d.id.padEnd(8)} ${String(results[i]).padStart(3)} · ${d.reason[profile]}`);
          await route([[DET_X + 6, ROWS[i]], [MERGE_X, ROWS[i]], [MERGE_X, AGG[1]]], "bg-info text-info", 0.6);
        }),
      );

      on("agg");
      const score = Math.round(DETECTORS.reduce((acc, d, i) => acc + d.weight * results[i], 0));
      // Any single critical signal escalates, whatever the weighted average says.
      const critical = DETECTORS.find((_, i) => results[i] >= 85);
      const t = critical ? HIGH : tierOf(score);
      setFinal(score);
      setTier(t);
      const wall = Math.max(...durations);
      const seq = durations.reduce((a, b) => a + b, 0);
      setTiming({ wall, seq });
      setClaimState("SCORED");
      log("INFO", `aggregator → weighted score ${score}/100 → tier ${tierOf(score).tier}  (result cached in Redis, audit row in PostgreSQL)`);
      if (critical && tierOf(score) !== HIGH) log("WARN", `aggregator → ${critical.id} signal is critical (≥85) → escalated to HIGH`);
      await sleep(300);

      log("INFO", `aggregator → produce ClaimScored to return.claims`);
      await route([AGG, [AGG[0], RETURN_Y], [TOPIC[0], RETURN_Y], [TOPIC[0], 57]], "bg-ok text-ok", 0.55);
      on("topic");
      await route([TOPIC, API], "bg-ok text-ok");
      on("api");
      setClaimState(t.state);
      const outcome =
        t.state === "APPROVED"
          ? "refund auto-approved"
          : t.state === "EVIDENCE_REQUESTED"
            ? "customer asked for more evidence"
            : "routed to a human reviewer — no automated denial (DPDPA)";
      log(t.state === "APPROVED" ? "OK" : "WARN", `return-api ← ClaimScored → state ${t.state} · ${outcome}`);
      await sleep(300);
      on();
    });

  const reset = () => {
    setScores({});
    setFinal(null);
    setTier(null);
    setTiming(null);
    setClaimState("IDLE");
    setOffset(0);
    setClaims(0);
    setLogs([]);
  };

  const t = tier;
  const stateTone =
    claimState === "APPROVED" ? "text-ok" : claimState === "MANUAL_REVIEW" ? "text-err" : claimState === "EVIDENCE_REQUESTED" ? "text-warn" : "text-info";

  return (
    <SimFrame
      controls={
        <>
          <Segmented
            label="Claim profile"
            value={profile}
            onChange={setProfile}
            disabled={busy}
            options={[
              { value: "genuine", label: "Genuine" },
              { value: "suspicious", label: "Suspicious" },
              { value: "ring", label: "Fraud ring" },
            ]}
          />
          <Button variant="primary" icon={Play} onClick={submit} disabled={busy}>
            Submit return claim
          </Button>
          <Button variant="ghost" icon={RotateCcw} onClick={reset} disabled={busy} aria-label="Reset claim stream simulation">
            Reset
          </Button>
        </>
      }
      stage={
        <Stage
          packets={packets}
          onLanded={landed}
          height="h-[440px]"
          minWidth="min-w-[720px]"
          label="TriNetra claim stream: customer portal, Spring Boot return API, Redpanda topic, five parallel fraud detectors and a score aggregator"
        >
          <Wire from={PORTAL} to={API} lit={active.has("portal")} />
          <Wire from={API} to={[36, TOPIC[1]]} lit={active.has("api")} />
          <Wire from={[48, TOPIC[1]]} to={FAN_IN} lit={active.has("topic")} />
          <Wire from={[FAN_IN[0], ROWS[0]]} to={[FAN_IN[0], ROWS[4]]} lit={active.size > 2} />
          <Wire from={[MERGE_X, ROWS[0]]} to={[MERGE_X, ROWS[4]]} lit={active.has("agg")} />
          <Wire from={[MERGE_X, AGG[1]]} to={AGG} lit={active.has("agg")} />
          {ROWS.map((y) => (
            <React.Fragment key={y}>
              <Wire from={[FAN_IN[0], y]} to={[DET_X - 6, y]} lit={active.size > 2} />
              <Wire from={[DET_X + 6, y]} to={[MERGE_X, y]} />
            </React.Fragment>
          ))}
          <Wire from={AGG} to={[TOPIC[0], RETURN_Y]} elbow="v" dashed />
          <Wire from={[TOPIC[0], RETURN_Y]} to={[TOPIC[0], 57]} dashed />

          <StageNode {...xy(PORTAL)} label="Portal" sub="claims intake" icon={Store} active={active.has("portal")} />
          <StageNode
            {...xy(API)}
            label="Return API"
            sub="state machine"
            icon={Server}
            active={active.has("api")}
            tone="info"
            width="w-[124px]"
            badge={<span className={`font-mono text-[9px] font-bold ${claimState === "IDLE" ? "text-ink-3" : stateTone}`}>{claimState}</span>}
          />

          {/* Redpanda topic */}
          <div
            className={`absolute z-20 w-[104px] -translate-x-1/2 -translate-y-1/2 rounded-xl border bg-surface-2 p-2 text-center transition-[border-color,box-shadow] duration-300 ${
              active.has("topic") ? "border-async shadow-[0_0_0_4px_rgb(179_166_236/0.15)]" : "border-line-strong"
            }`}
            style={{ left: `${TOPIC[0]}%`, top: `${TOPIC[1]}%` }}
          >
            <div className="font-mono text-[10.5px] font-semibold uppercase tracking-wide text-ink">Redpanda</div>
            <div className="font-mono text-[9.5px] text-ink-3">return.claims</div>
            <div className="mt-1.5 flex justify-center gap-0.5">
              {Array.from({ length: 6 }, (_, i) => {
                const filled = i < Math.min(offset, 6);
                return <span key={i} className={`h-3 w-2.5 rounded-sm ${filled ? "bg-async/70" : "bg-surface-4"}`} />;
              })}
            </div>
            <div className="mt-1 font-mono text-[9px] text-ink-3">offset {offset}</div>
          </div>

          {DETECTORS.map((d, i) => {
            const sc = scores[d.id];
            return (
              <div
                key={d.id}
                className={`absolute z-20 w-[132px] -translate-x-1/2 -translate-y-1/2 rounded-xl border bg-surface-2 px-2.5 py-1.5 transition-[border-color,box-shadow] duration-300 ${
                  active.has(d.id) ? "border-info shadow-[0_0_0_4px_rgb(143_191_232/0.12)]" : "border-line-strong"
                }`}
                style={{ left: `${DET_X}%`, top: `${ROWS[i]}%` }}
              >
                <div className="flex items-center gap-1.5">
                  <d.icon size={12} className="shrink-0 text-ink-3" aria-hidden="true" />
                  <span className="font-mono text-[10px] font-semibold uppercase text-ink">{d.label}</span>
                  <span className={`ml-auto font-mono text-[10px] font-bold tabular-nums ${sc == null ? "text-ink-3" : sc >= 50 ? "text-err" : "text-ok"}`}>
                    {sc == null ? (active.has(d.id) ? "…" : "—") : sc}
                  </span>
                </div>
                <div className="mt-1 h-1 overflow-hidden rounded-full bg-surface-4">
                  <div
                    className={`h-full origin-left rounded-full transition-transform duration-500 ${sc != null && sc >= 50 ? "bg-err" : "bg-ok"}`}
                    style={{ transform: `scaleX(${(sc ?? 0) / 100})` }}
                  />
                </div>
              </div>
            );
          })}

          {/* Aggregator with score gauge */}
          <div
            className={`absolute z-20 w-[112px] -translate-x-1/2 -translate-y-1/2 rounded-xl border bg-surface-2 px-2.5 py-2 text-center transition-[border-color,box-shadow] duration-300 ${
              active.has("agg") ? "border-accent shadow-[0_0_0_4px_rgb(183_209_141/0.12)]" : "border-line-strong"
            }`}
            style={{ left: `${AGG[0]}%`, top: `${AGG[1]}%` }}
          >
            <Gauge size={15} className="mx-auto mb-1 text-ink-3" aria-hidden="true" />
            <div className="font-mono text-[10.5px] font-semibold uppercase tracking-wide text-ink">Aggregator</div>
            <div className={`mt-1 font-display text-2xl font-semibold tabular-nums ${t ? t.tone : "text-ink-3"}`}>{final ?? "—"}</div>
            <div className="mt-1 h-1 overflow-hidden rounded-full bg-surface-4">
              <div className={`h-full origin-left rounded-full transition-transform duration-700 ${t?.bar ?? "bg-ok"}`} style={{ transform: `scaleX(${(final ?? 0) / 100})` }} />
            </div>
            <div className={`mt-1 font-mono text-[9px] font-bold ${t ? t.tone : "text-ink-3"}`}>{t ? `${t.tier} RISK` : "0–100"}</div>
          </div>
          <span className="absolute left-[46%] z-20 font-mono text-[9.5px] text-ink-3" style={{ top: `${RETURN_Y - 4}%` }}>
            ClaimScored event
          </span>
        </Stage>
      }
      stats={
        <StatGrid
          items={[
            { label: "claims processed", value: claims },
            { label: "wall-clock (parallel)", value: timing ? `${(timing.wall / 1000).toFixed(2)} s` : "—", tone: "text-ok" },
            { label: "if run one by one", value: timing ? `${(timing.seq / 1000).toFixed(2)} s` : "—", tone: "text-warn" },
            { label: "risk tier", value: t ? t.tier : "—", tone: t?.tone },
          ]}
        />
      }
      logs={<LogStream logs={logs} empty="$ choose a claim profile and submit it" />}
      note="Five detectors read the same claim at the same time from the event stream, so the wait is the slowest check, not the sum of all five. Their results combine into one 0–100 risk score, and any single critical signal escalates the claim on its own. High-risk claims go to a person for review and are never denied automatically. Scores, weights and timings here are made up for illustration."
    />
  );
};

const xy = ([x, y]: P) => ({ x, y });
