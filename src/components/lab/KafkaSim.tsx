import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bug, RotateCcw, Send, Server, Users } from "lucide-react";
import { Button } from "../ui/primitives";
import { LogStream, SimSection, Stage, StageNode, StatGrid, Wire } from "./kit";
import { useSim } from "./useSim";

const PRODUCER: [number, number] = [11, 42];
const CONSUMER: [number, number] = [89, 42];
const LANE_Y = [18, 42, 66];
const DLT_Y = 88;
const LANE_IN = 30; // x where packets enter a lane
const LANE_OUT = 70;

interface Msg {
  id: number;
  offset: number;
  key: string;
  bad?: boolean;
  consumed?: boolean;
}

/** Tiny deterministic string hash — stands in for Kafka's murmur2 partitioner. */
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

const Lane: React.FC<{ y: number; label: string; msgs: Msg[]; commit?: number; dead?: boolean; highlight?: boolean }> = ({
  y,
  label,
  msgs,
  commit,
  dead,
  highlight,
}) => (
  <div
    className={`absolute z-20 flex h-[15%] items-center gap-2 rounded-lg border px-2.5 transition-colors ${
      dead ? "border-err/40 bg-err/[0.06]" : highlight ? "border-accent/60 bg-surface-3" : "border-line-strong bg-surface-2/90"
    }`}
    style={{ left: `${LANE_IN - 2}%`, right: `${100 - LANE_OUT - 2}%`, top: `${y}%`, transform: "translateY(-50%)" }}
  >
    <span className={`w-[74px] shrink-0 font-mono text-[10.5px] ${dead ? "text-err" : "text-ink-3"}`}>{label}</span>
    <div className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden">
      <AnimatePresence initial={false}>
        {msgs.slice(-9).map((m) => (
          <motion.span
            key={m.id}
            layout
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`grid h-6 min-w-6 shrink-0 place-items-center rounded px-1 font-mono text-[10px] ${
              dead || m.bad
                ? "bg-err/20 text-err"
                : m.consumed
                  ? "bg-surface-4 text-ink-3"
                  : "bg-accent/25 text-accent-strong"
            }`}
            title={`${m.key} @ offset ${m.offset}`}
          >
            {m.offset}
          </motion.span>
        ))}
      </AnimatePresence>
    </div>
    {commit !== undefined && <span className="shrink-0 font-mono text-[10px] text-ink-3">↳ {commit}</span>}
  </div>
);

export const KafkaSim: React.FC = () => {
  const { busy, logs, setLogs, log, sleep, send, packets, landed, run } = useSim();
  const [lanes, setLanes] = useState<Msg[][]>([[], [], []]);
  const [dlt, setDlt] = useState<Msg[]>([]);
  const [committed, setCommitted] = useState([0, 0, 0]);
  const [counter, setCounter] = useState(1000);
  const [active, setActive] = useState<"producer" | "consumer" | null>(null);
  const [failing, setFailing] = useState(false);
  const [hot, setHot] = useState<number | null>(null);

  const publish = (bad: boolean) =>
    run(async () => {
      const n = counter + 1;
      setCounter(n);
      const key = `order-${n}`;
      const p = hash(key) % 3;
      const offset = lanes[p].length;
      const msg: Msg = { id: n, offset, key, bad };

      setActive("producer");
      log("INFO", `producer → OrderCreated{key=${key}}${bad ? " (malformed payload)" : ""}`);
      log("INFO", `partitioner → hash("${key}") % 3 = ${p}`);
      await send(PRODUCER, [LANE_IN, LANE_Y[p]], "bg-accent text-accent");
      setActive(null);
      setHot(p);
      setLanes((ls) => ls.map((l, i) => (i === p ? [...l, msg] : l)));
      log("INFO", `broker  → appended to orders-${p} @ offset ${offset}`);
      await sleep(350);

      await send([LANE_OUT, LANE_Y[p]], CONSUMER, "bg-async text-async");
      setActive("consumer");

      if (!bad) {
        await sleep(300);
        setLanes((ls) => ls.map((l, i) => (i === p ? l.map((m) => (m.id === n ? { ...m, consumed: true } : m)) : l)));
        setCommitted((c) => c.map((v, i) => (i === p ? offset + 1 : v)));
        log("OK", `group-A ← processed ${key}; committed orders-${p} offset ${offset + 1}`);
      } else {
        setFailing(true);
        for (let attempt = 1; attempt <= 3; attempt++) {
          log("ERROR", `group-A ✕ deserialization failed for ${key} (attempt ${attempt}/3)`);
          await sleep(420);
        }
        log("WARN", `group-A → retries exhausted; republishing to orders.DLT`);
        await send(CONSUMER, [LANE_OUT, DLT_Y], "bg-err text-err");
        setDlt((d) => [...d, { ...msg, offset: d.length }]);
        setLanes((ls) => ls.map((l, i) => (i === p ? l.map((m) => (m.id === n ? { ...m, consumed: true } : m)) : l)));
        setCommitted((c) => c.map((v, i) => (i === p ? offset + 1 : v)));
        log("INFO", `group-A → committed orders-${p} offset ${offset + 1} — partition keeps flowing`);
        setFailing(false);
      }
      await sleep(250);
      setActive(null);
      setHot(null);
    });

  const reset = () => {
    setLanes([[], [], []]);
    setDlt([]);
    setCommitted([0, 0, 0]);
    setLogs([]);
  };

  const total = lanes.reduce((a, l) => a + l.length, 0);
  const lag = lanes.reduce((a, l, i) => a + (l.length - committed[i]), 0);

  return (
    <SimSection
      id="events"
      path="/simulate/events"
      title="Kafka partitions & a dead-letter topic"
      lede="Each event's key is hashed to pick a partition, so events for the same key stay ordered. Publish a malformed event to watch the consumer retry, give up, and park it on a dead-letter topic without blocking the partition."
      controls={
        <>
          <Button variant="primary" icon={Send} onClick={() => publish(false)} disabled={busy}>
            Publish event
          </Button>
          <Button icon={Bug} onClick={() => publish(true)} disabled={busy}>
            Publish bad event
          </Button>
          <Button variant="ghost" icon={RotateCcw} onClick={reset} disabled={busy} aria-label="Reset Kafka simulation">
            Reset
          </Button>
        </>
      }
      stage={
        <Stage
          packets={packets}
          onLanded={landed}
          height="h-[360px]"
          label="Order service producing to a Kafka topic with three partitions, consumed by consumer group A, with a dead-letter topic below"
        >
          {LANE_Y.map((y) => (
            <React.Fragment key={y}>
              <Wire from={PRODUCER} to={[LANE_IN - 2, y]} />
              <Wire from={[LANE_OUT + 2, y]} to={CONSUMER} />
            </React.Fragment>
          ))}
          <Wire from={CONSUMER} to={[LANE_OUT + 2, DLT_Y]} dashed />
          <StageNode x={PRODUCER[0]} y={PRODUCER[1]} label="Producer" sub="order-service" icon={Server} active={active === "producer"} />
          <StageNode
            x={CONSUMER[0]}
            y={CONSUMER[1]}
            label="Group A"
            sub="consumer"
            icon={Users}
            active={active === "consumer"}
            tone={failing ? "err" : "async"}
            badge={failing && <span className="font-mono text-[10px] font-bold text-err">RETRYING</span>}
          />
          <div className="absolute left-[28%] right-[28%] top-[3%] z-20 text-center font-mono text-[10.5px] text-ink-3">
            topic: <span className="text-ink-2">orders</span> · 3 partitions · ↳ committed offset
          </div>
          {LANE_Y.map((y, i) => (
            <Lane key={i} y={y} label={`orders-${i}`} msgs={lanes[i]} commit={committed[i]} highlight={hot === i} />
          ))}
          <Lane y={DLT_Y} label="orders.DLT" msgs={dlt} dead />
        </Stage>
      }
      stats={
        <StatGrid
          items={[
            { label: "events produced", value: total },
            { label: "consumer lag", value: lag, tone: lag > 0 ? "text-warn" : "text-ok" },
            { label: "dead-lettered", value: dlt.length, tone: dlt.length ? "text-err" : "text-ink" },
            { label: "partitions", value: 3 },
          ]}
        />
      }
      logs={<LogStream logs={logs} empty="$ topic orders is empty — publish an event" />}
      translation="Kafka splits a topic into partitions so multiple consumers can read in parallel. Kafka doesn't have a built-in dead-letter queue like RabbitMQ — instead, failed events are commonly republished to a separate dead-letter topic so they can be inspected or retried later."
    />
  );
};
