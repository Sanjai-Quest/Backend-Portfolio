import React, { useRef, useState } from "react";
import { Ban, Bot, Database, Globe, HardDrive, Laptop, Play, RotateCcw, Server, Sparkles, Zap } from "lucide-react";
import { Button } from "../ui/primitives";
import { LogStream, Segmented, SimFrame, Stage, StageNode, StatGrid, Wire } from "../lab/kit";
import { useSim } from "../lab/useSim";

/* Stage coordinates (percent of the stage box) */
type P = [number, number];
const CLIENT: P = [8, 50];
const GATEWAY: P = [25, 50];
const BROKER: P = [45, 50];
const WORKER: P = [64, 39];
const REDIS: P = [87, 13];
const OSV: P = [87, 39];
const AI: P = [64, 63];
const GROQ: P = [87, 63];
const PG: P = [25, 88];
const FORK: P = [76, 39];
const FORK_UP: P = [76, 13];
const BROKER_R_TOP: P = [52, 39];
const BROKER_R_BOT: P = [52, 63];
const AI_DOWN: P = [64, 88];

/** Sample repositories. The storefront fork shares its lockfile with storefront,
 *  so its dependency lookup is a cache hit — that's the duplicate-request case. */
const REPOS = {
  "acme/payments-api": { lock: "a91f", findings: 7 },
  "acme/storefront": { lock: "5c2e", findings: 12 },
  "acme/storefront-fork": { lock: "5c2e", findings: 12 },
} as const;
type Repo = keyof typeof REPOS;

type Status = "IDLE" | "QUEUED" | "CLONING" | "SCANNING" | "ENRICHING" | "COMPLETED" | "CANCELLED";
const STATUS_TONE: Record<Status, string> = {
  IDLE: "text-ink-3",
  QUEUED: "text-info",
  CLONING: "text-info",
  SCANNING: "text-async",
  ENRICHING: "text-ok",
  COMPLETED: "text-ok",
  CANCELLED: "text-err",
};

class Aborted extends Error {}

export const ScanPipelineSim: React.FC = () => {
  const { busy, logs, setLogs, log, sleep, send, packets, landed, run } = useSim();
  const [repo, setRepo] = useState<Repo>("acme/payments-api");
  const [active, setActive] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("IDLE");
  const [queues, setQueues] = useState({ jobs: 0, enrich: 0, cancel: 0 });
  const [cache, setCache] = useState<Record<string, number>>({});
  const [stats, setStats] = useState({ done: 0, hits: 0, misses: 0, cancelled: 0, lastMs: 0 });
  const [cancelState, setCancelState] = useState<"idle" | "sending">("idle");
  const [cancellable, setCancellable] = useState(false);
  const cancelArrived = useRef(false);
  const scanSeq = useRef(100);

  /** Send a packet along a multi-point orthogonal route. */
  const route = async (points: P[], tone: string, speed = 1) => {
    for (let i = 0; i < points.length - 1; i++) {
      const [a, b] = [points[i], points[i + 1]];
      const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
      await send(a, b, tone, Math.max(0.22, (dist / 38) * speed));
    }
  };

  const bump = (q: keyof typeof queues, d: number) => setQueues((s) => ({ ...s, [q]: Math.max(0, s[q] + d) }));

  const checkpoint = () => {
    if (cancelArrived.current) throw new Aborted();
  };

  const scan = () =>
    run(async () => {
      const id = ++scanSeq.current;
      const { lock, findings } = REPOS[repo];
      const key = `osv:lock:${lock}`;
      let simulatedMs = 0;
      cancelArrived.current = false;

      try {
        setStatus("QUEUED");
        setActive("client");
        log("INFO", `client → POST /api/scans {repo: "${repo}"}  (JWT)`);
        await route([CLIENT, GATEWAY], "bg-accent text-accent");
        setActive("gateway");
        log("INFO", `gateway → publish ScanJob#${id} to queue scan.jobs`);
        await Promise.all([route([GATEWAY, BROKER], "bg-accent text-accent"), route([GATEWAY, CLIENT], "bg-ok text-ok", 0.8)]);
        bump("jobs", 1);
        log("OK", `gateway ← 202 Accepted {scanId: ${id}} — the user is not kept waiting`);
        setActive("broker");
        await sleep(350);

        await route([BROKER_R_TOP, WORKER], "bg-async text-async");
        bump("jobs", -1);
        setActive("worker");
        setCancellable(true);
        log("INFO", `worker ← consumed ScanJob#${id} from scan.jobs`);

        setStatus("CLONING");
        log("INFO", `worker → git clone --depth 1 ${repo}`);
        await sleep(800);
        simulatedMs += 1400;
        checkpoint();

        setStatus("SCANNING");
        log("INFO", `worker → GET ${key}  (Redis, before calling any scanner)`);
        await route([WORKER, FORK, FORK_UP, REDIS], "bg-mutation text-mutation", 0.7);
        setActive("redis");
        const hit = cache[key] !== undefined;
        if (hit) {
          await route([REDIS, FORK_UP, FORK, WORKER], "bg-ok text-ok", 0.7);
          simulatedMs += 4;
          setStats((s) => ({ ...s, hits: s.hits + 1 }));
          log("OK", `redis HIT ${key} → reused dependency advisories (≈4 ms, no external call)`);
        } else {
          await route([REDIS, FORK_UP, FORK, WORKER], "bg-err text-err", 0.7);
          setStats((s) => ({ ...s, misses: s.misses + 1 }));
          log("WARN", `redis MISS ${key} → calling the OSV vulnerability API`);
          checkpoint();
          setActive("osv");
          await route([WORKER, OSV], "bg-err text-err", 0.8);
          await sleep(900);
          simulatedMs += 1250;
          await route([OSV, WORKER], "bg-err text-err", 0.8);
          log("INFO", `osv ← ${findings} advisories matched (≈1.25 s)`);
          await route([WORKER, FORK, FORK_UP, REDIS], "bg-mutation text-mutation", 0.7);
          setCache((c) => ({ ...c, [key]: findings }));
          log("INFO", `worker → SET ${key} EX 86400 — the next scan of this lockfile skips OSV`);
        }
        setActive("worker");
        checkpoint();

        setStatus("ENRICHING");
        setCancellable(false);
        log("INFO", `worker → publish EnrichRequest#${id} to queue ai.enrich`);
        await route([WORKER, BROKER_R_TOP], "bg-accent text-accent");
        bump("enrich", 1);
        await sleep(250);
        await route([BROKER_R_BOT, AI], "bg-async text-async");
        bump("enrich", -1);
        setActive("ai");
        log("INFO", `ai-service ← EnrichRequest#${id} → Groq llama-3.3-70b`);
        await route([AI, GROQ], "bg-ok text-ok");
        setActive("groq");
        await sleep(700);
        simulatedMs += 2100;
        await route([GROQ, AI], "bg-ok text-ok");
        log("OK", `ai-service ← plain-English explanation + fix advice for ${findings} findings`);
        setActive("ai");

        await route([AI, AI_DOWN, PG], "bg-mutation text-mutation", 0.8);
        setActive("pg");
        log("INFO", `INSERT INTO scan_reports (scan_id=${id}, findings=${findings})  — PostgreSQL`);
        await route([PG, GATEWAY], "bg-ok text-ok");
        setActive("gateway");
        await route([GATEWAY, CLIENT], "bg-ok text-ok");
        setActive("client");
        setStatus("COMPLETED");
        setStats((s) => ({ ...s, done: s.done + 1, lastMs: simulatedMs }));
        log("OK", `STOMP /topic/scans/${id} → COMPLETED · ${findings} findings · ≈${(simulatedMs / 1000).toFixed(2)} s`);
      } catch (e) {
        if (!(e instanceof Aborted)) throw e;
        bump("cancel", -1);
        log("WARN", `worker → cancellation for ScanJob#${id} received between steps → stopping, ack job`);
        setActive("gateway");
        await route([WORKER, BROKER_R_TOP], "bg-err text-err", 0.6);
        await route([BROKER, GATEWAY, CLIENT], "bg-err text-err", 0.6);
        setStatus("CANCELLED");
        setStats((s) => ({ ...s, cancelled: s.cancelled + 1 }));
        log("INFO", `STOMP /topic/scans/${id} → CANCELLED`);
      } finally {
        cancelArrived.current = false;
        setCancellable(false);
        setCancelState("idle");
        await sleep(200);
        setActive(null);
      }
    });

  const cancel = async () => {
    if (cancelState !== "idle") return;
    setCancelState("sending");
    log("WARN", "client → DELETE /api/scans/current → gateway publishes to scan.cancel");
    try {
      await route([CLIENT, GATEWAY, BROKER], "bg-err text-err", 0.6);
      bump("cancel", 1);
      await route([BROKER_R_TOP, WORKER], "bg-err text-err", 0.6);
      cancelArrived.current = true;
    } catch {
      /* unmounted */
    }
  };

  const reset = () => {
    setCache({});
    setStats({ done: 0, hits: 0, misses: 0, cancelled: 0, lastMs: 0 });
    setQueues({ jobs: 0, enrich: 0, cancel: 0 });
    setStatus("IDLE");
    setLogs([]);
  };

  const lookups = stats.hits + stats.misses;
  const is = (n: string) => active === n;

  return (
    <SimFrame
      controls={
        <>
          <Segmented
            label="Repository to scan"
            value={repo}
            onChange={setRepo}
            disabled={busy}
            options={(Object.keys(REPOS) as Repo[]).map((r) => ({ value: r, label: r.replace("acme/", "") }))}
          />
          <Button variant="primary" icon={Play} onClick={scan} disabled={busy}>
            Scan
          </Button>
          <Button icon={Ban} onClick={cancel} disabled={!cancellable || cancelState !== "idle"}>
            Cancel scan
          </Button>
          <Button variant="ghost" icon={RotateCcw} onClick={reset} disabled={busy} aria-label="Reset scan pipeline simulation">
            Reset
          </Button>
        </>
      }
      stage={
        <Stage
          packets={packets}
          onLanded={landed}
          height="h-[420px]"
          minWidth="min-w-[700px]"
          label="DevSecWatch scan pipeline: client, gateway, RabbitMQ with scan, enrichment and cancellation queues, worker service, Redis cache, OSV API, AI service, Groq LLM and PostgreSQL"
        >
          <Wire from={CLIENT} to={GATEWAY} lit={is("client") || is("gateway")} />
          <Wire from={GATEWAY} to={[38, 50]} lit={is("gateway") || is("broker")} />
          <Wire from={BROKER_R_TOP} to={WORKER} lit={is("worker")} />
          <Wire from={BROKER_R_BOT} to={AI} lit={is("ai")} />
          <Wire from={WORKER} to={OSV} lit={is("osv")} dashed />
          <Wire from={FORK} to={REDIS} elbow="v" lit={is("redis")} />
          <Wire from={AI} to={GROQ} lit={is("groq")} dashed />
          <Wire from={AI} to={PG} elbow="v" lit={is("pg")} />
          <Wire from={GATEWAY} to={PG} lit={is("pg")} />

          <StageNode
            {...xy(CLIENT)}
            label="Client"
            sub="Vite · STOMP"
            icon={Laptop}
            active={is("client")}
            tone={status === "CANCELLED" ? "err" : "accent"}
            badge={<span className={`font-mono text-[9.5px] font-bold ${STATUS_TONE[status]}`}>{status}</span>}
          />
          <StageNode {...xy(GATEWAY)} label="Gateway" sub="Spring :8080" icon={Server} active={is("gateway")} />

          {/* RabbitMQ with its three named queues */}
          <div
            className={`absolute z-20 w-[118px] -translate-x-1/2 -translate-y-1/2 rounded-xl border bg-surface-2 p-2 transition-[border-color,box-shadow] duration-300 ${
              is("broker") ? "border-async shadow-[0_0_0_4px_rgb(179_166_236/0.15)]" : "border-line-strong"
            }`}
            style={{ left: `${BROKER[0]}%`, top: `${BROKER[1]}%` }}
          >
            <div className="mb-1.5 text-center font-mono text-[10.5px] font-semibold uppercase tracking-wide text-ink">RabbitMQ</div>
            {(
              [
                ["scan.jobs", queues.jobs, "bg-accent"],
                ["ai.enrich", queues.enrich, "bg-ok"],
                ["scan.cancel", queues.cancel, "bg-err"],
              ] as const
            ).map(([name, n, tone]) => (
              <div key={name} className="mt-1 flex items-center justify-between gap-1 rounded-md border border-line bg-bg/70 px-1.5 py-1">
                <span className="font-mono text-[9px] text-ink-3">{name}</span>
                <span className="flex gap-0.5">
                  {n === 0 ? (
                    <span className="font-mono text-[9px] text-ink-3">0</span>
                  ) : (
                    Array.from({ length: Math.min(n, 3) }, (_, i) => <span key={i} className={`h-2 w-2 rounded-sm ${tone}`} />)
                  )}
                </span>
              </div>
            ))}
          </div>

          <StageNode {...xy(WORKER)} label="Worker" sub="clone · scan" icon={Server} active={is("worker")} tone="info" />
          <StageNode
            {...xy(REDIS)}
            label="Redis"
            sub="Upstash cache"
            icon={Zap}
            active={is("redis")}
            tone="mutation"
            badge={<span className="font-mono text-[9.5px] text-ink-3">{Object.keys(cache).length} keys</span>}
          />
          <StageNode {...xy(OSV)} label="OSV API" sub="external · slow" icon={Globe} active={is("osv")} tone="err" />
          <StageNode {...xy(AI)} label="AI service" sub="FastAPI" icon={Bot} active={is("ai")} tone="ok" />
          <StageNode {...xy(GROQ)} label="Groq LLM" sub="llama-3.3-70b" icon={Sparkles} active={is("groq")} tone="ok" />
          <StageNode {...xy(PG)} label="PostgreSQL" sub="Neon · reports" icon={Database} active={is("pg")} tone="mutation" />
          <span className="absolute bottom-3 right-4 z-20 flex items-center gap-1.5 font-mono text-[10px] text-ink-3">
            <HardDrive size={11} aria-hidden="true" /> straight packets = calls · queues = async hand-offs
          </span>
        </Stage>
      }
      stats={
        <StatGrid
          items={[
            { label: "scans completed", value: stats.done },
            {
              label: "cache hit ratio",
              value: lookups ? `${Math.round((stats.hits / lookups) * 100)}%` : "—",
              tone: lookups && stats.hits ? "text-ok" : "text-ink",
            },
            { label: "last scan (sim)", value: stats.lastMs ? `${(stats.lastMs / 1000).toFixed(2)} s` : "—" },
            { label: "cancelled", value: stats.cancelled, tone: stats.cancelled ? "text-err" : "text-ink" },
          ]}
        />
      }
      logs={<LogStream logs={logs} empty="$ pick a repository and press Scan. Then scan storefront-fork after storefront." />}
      note="The gateway answers 202 Accepted at once and the scan runs in the background through RabbitMQ. The worker checks Redis before calling the slow OSV API, so a second scan of the same lockfile (try the storefront fork) skips the external call. A cancel request travels on its own queue and the worker checks for it between steps. Timings and findings are illustrative."
    />
  );
};

const xy = ([x, y]: P) => ({ x, y });
