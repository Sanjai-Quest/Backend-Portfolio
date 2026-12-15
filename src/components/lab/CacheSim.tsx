import React, { useEffect, useState } from "react";
import { Database, Monitor, RotateCcw, Send, Trash2, Zap } from "lucide-react";
import { Button } from "../ui/primitives";
import { LogStream, SimSection, Stage, StageNode, StatGrid, Wire } from "./kit";
import { useSim } from "./useSim";

const KEYS = ["movie:42", "movie:7", "movie:99"];
const TTL = 20; // seconds

const CLIENT: [number, number] = [12, 50];
const REDIS: [number, number] = [50, 50];
const DB: [number, number] = [88, 50];

interface Req {
  id: number;
  key: string;
  hit: boolean;
  ms: number;
}

export const CacheSim: React.FC = () => {
  const { busy, logs, setLogs, log, sleep, send, packets, landed, run } = useSim();
  const [key, setKey] = useState(KEYS[0]);
  const [cache, setCache] = useState<Record<string, number>>({}); // key -> expiresAt (ms)
  const [history, setHistory] = useState<Req[]>([]);
  const [active, setActive] = useState<"client" | "redis" | "db" | null>(null);
  const [verdict, setVerdict] = useState<"HIT" | "MISS" | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // Tick so TTL countdowns render and expired keys disappear.
  useEffect(() => {
    const t = setInterval(() => {
      const n = Date.now();
      setNow(n);
      setCache((c) => {
        const live = Object.fromEntries(Object.entries(c).filter(([, exp]) => exp > n));
        return Object.keys(live).length === Object.keys(c).length ? c : live;
      });
    }, 500);
    return () => clearInterval(t);
  }, []);

  const request = () =>
    run(async () => {
      const hit = (cache[key] ?? 0) > Date.now();
      setVerdict(null);
      setActive("client");
      log("INFO", `client → GET /api/movies/${key.split(":")[1]}`);
      await send(CLIENT, REDIS, "bg-info text-info");
      setActive("redis");
      log("INFO", `redis  → GET ${key}`);
      await sleep(250);

      if (hit) {
        const ms = 2 + Math.round(Math.random() * 4);
        setVerdict("HIT");
        log("OK", `redis  ← HIT ${key} (ttl ${Math.ceil((cache[key] - Date.now()) / 1000)}s) — served from memory`);
        await send(REDIS, CLIENT, "bg-ok text-ok");
        setActive("client");
        log("OK", `client ← 200 OK in ${ms} ms (fast path)`);
        setHistory((h) => [...h.slice(-13), { id: Date.now(), key, hit: true, ms }]);
      } else {
        const ms = 110 + Math.round(Math.random() * 70);
        setVerdict("MISS");
        log("WARN", `redis  ← MISS ${key} — falling through to the database`);
        await send(REDIS, DB, "bg-warn text-warn");
        setActive("db");
        log("INFO", `postgres → SELECT * FROM movies WHERE id = ${key.split(":")[1]}`);
        await sleep(700);
        await send(DB, REDIS, "bg-mutation text-mutation");
        setActive("redis");
        setCache((c) => ({ ...c, [key]: Date.now() + TTL * 1000 }));
        log("INFO", `redis  → SET ${key} EX ${TTL} (cache-aside write)`);
        await sleep(200);
        await send(REDIS, CLIENT, "bg-ok text-ok");
        setActive("client");
        log("OK", `client ← 200 OK in ${ms} ms (slow path)`);
        setHistory((h) => [...h.slice(-13), { id: Date.now(), key, hit: false, ms }]);
      }
      await sleep(300);
      setActive(null);
    });

  const evict = () => {
    setCache((c) => {
      const next = { ...c };
      delete next[key];
      return next;
    });
    log("WARN", `redis  → DEL ${key} (manual eviction)`);
  };

  const reset = () => {
    setCache({});
    setHistory([]);
    setLogs([]);
    setVerdict(null);
  };

  const hits = history.filter((h) => h.hit).length;
  const ratio = history.length ? Math.round((hits / history.length) * 100) : 0;
  const avg = history.length ? Math.round(history.reduce((a, h) => a + h.ms, 0) / history.length) : 0;
  const maxMs = 180;
  const cached = Object.entries(cache);

  return (
    <SimSection
      id="cache"
      path="/simulate/cache"
      title="Cache-aside with Redis"
      lede="Pick a key and send requests. The first read misses and goes to PostgreSQL; the result is written back with a TTL, so repeats are served from memory until the key expires."
      controls={
        <>
          <div role="radiogroup" aria-label="Cache key" className="flex rounded-xl border border-line-strong bg-surface-2 p-1">
            {KEYS.map((k) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={key === k}
                onClick={() => setKey(k)}
                className={`min-h-9 rounded-lg px-3 font-mono text-xs transition-colors ${
                  key === k ? "bg-surface-4 text-ink" : "text-ink-3 hover:text-ink-2"
                }`}
              >
                {k}
              </button>
            ))}
          </div>
          <Button variant="primary" icon={Send} onClick={request} disabled={busy}>
            Send request
          </Button>
          <Button icon={Trash2} onClick={evict} disabled={busy || !cache[key]}>
            Evict key
          </Button>
          <Button variant="ghost" icon={RotateCcw} onClick={reset} disabled={busy} aria-label="Reset cache simulation">
            Reset
          </Button>
        </>
      }
      stage={
        <Stage packets={packets} onLanded={landed} label="Client, Redis cache and PostgreSQL database connected in a line">
          <Wire from={CLIENT} to={REDIS} />
          <Wire from={REDIS} to={DB} dashed />
          <StageNode x={CLIENT[0]} y={CLIENT[1]} label="Client" sub="api gateway" icon={Monitor} active={active === "client"} />
          <StageNode
            x={REDIS[0]}
            y={REDIS[1]}
            label="Redis"
            sub="redis.internal"
            icon={Zap}
            active={active === "redis"}
            tone={verdict === "MISS" ? "err" : "ok"}
            badge={
              verdict && (
                <span className={`font-mono text-[10px] font-bold ${verdict === "HIT" ? "text-ok" : "text-warn"}`}>{verdict}</span>
              )
            }
          />
          <StageNode x={DB[0]} y={DB[1]} label="PostgreSQL" sub="disk · slow" icon={Database} active={active === "db"} tone="mutation" />

          {/* Live keyspace */}
          <div className="absolute left-[34%] right-[34%] top-[70%] z-20 rounded-lg border border-line bg-surface/90 p-2.5 font-mono text-[11px]">
            <div className="mb-1.5 flex justify-between text-ink-3">
              <span>keyspace</span>
              <span>{cached.length} keys</span>
            </div>
            {cached.length === 0 ? (
              <div className="text-ink-3">(empty — cold cache)</div>
            ) : (
              cached.map(([k, exp]) => {
                const left = Math.max(0, (exp - now) / 1000);
                return (
                  <div key={k} className="flex items-center gap-2">
                    <span className="w-16 text-ink-2">{k}</span>
                    <span className="h-1 flex-1 overflow-hidden rounded bg-surface-4">
                      <span className="block h-full bg-ok transition-[width] duration-500" style={{ width: `${(left / TTL) * 100}%` }} />
                    </span>
                    <span className="w-7 text-right text-ink-3">{Math.ceil(left)}s</span>
                  </div>
                );
              })
            )}
          </div>

          {/* Latency sparkline */}
          <div className="absolute left-4 top-4 z-20 font-mono text-[10.5px] text-ink-3">
            <div className="mb-1.5">latency per request</div>
            <div className="flex h-12 items-end gap-1" aria-hidden="true">
              {history.length === 0 && <span className="text-ink-3/70">—</span>}
              {history.map((h) => (
                <span
                  key={h.id}
                  className={`w-2.5 rounded-sm ${h.hit ? "bg-ok" : "bg-warn"}`}
                  style={{ height: `${Math.max(6, (h.ms / maxMs) * 100)}%` }}
                  title={`${h.key}: ${h.ms} ms ${h.hit ? "hit" : "miss"}`}
                />
              ))}
            </div>
          </div>
        </Stage>
      }
      stats={
        <StatGrid
          items={[
            { label: "requests", value: history.length },
            { label: "hit ratio", value: `${ratio}%`, tone: ratio >= 50 ? "text-ok" : "text-ink" },
            { label: "avg latency (sim)", value: history.length ? `${avg} ms` : "—" },
            {
              label: "last",
              value: history.length ? `${history[history.length - 1].ms} ms` : "—",
              tone: history.at(-1)?.hit ? "text-ok" : "text-warn",
            },
          ]}
        />
      }
      logs={<LogStream logs={logs} empty="$ awaiting first request — pick a key and press Send request" />}
      translation="A cache miss means the data wasn't stored in memory yet, so the system had to fetch it from the database — that's the slow path. A cache hit means it was already stored in fast memory, returning the response instantly. Latencies here are simulated; the real-world version of this pattern cut API response time by 38% during my internship."
    />
  );
};
