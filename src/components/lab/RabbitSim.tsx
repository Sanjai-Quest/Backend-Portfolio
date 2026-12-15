import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Bug, Cpu, RotateCcw, Send, Server, Shuffle, Truck } from "lucide-react";
import { Button } from "../ui/primitives";
import { LogStream, SimSection, Stage, StageNode, StatGrid, Wire } from "./kit";
import { useSim } from "./useSim";

const PRODUCER: [number, number] = [11, 45];
const EXCHANGE: [number, number] = [33, 45];
const Q_X = [50, 70]; // queue lane left/right edges in %
const NOTIF_Y = 24;
const SHIP_Y = 58;
const DLQ_Y = 88;
const W_NOTIF: [number, number] = [89, NOTIF_Y];
const W_SHIP: [number, number] = [89, SHIP_Y];

interface Task {
  id: number;
  state: "ready" | "unacked" | "acked" | "dead";
}

const Queue: React.FC<{ y: number; name: string; tasks: Task[]; dead?: boolean; icon: React.ReactNode }> = ({ y, name, tasks, dead, icon }) => (
  <div
    className={`absolute z-20 flex h-[16%] items-center gap-2 rounded-lg border px-2.5 ${
      dead ? "border-err/40 bg-err/[0.06]" : "border-line-strong bg-surface-2/90"
    }`}
    style={{ left: `${Q_X[0] - 6}%`, right: `${100 - Q_X[1] - 6}%`, top: `${y}%`, transform: "translateY(-50%)" }}
  >
    <span className={`flex w-[118px] shrink-0 items-center gap-1.5 font-mono text-[10.5px] ${dead ? "text-err" : "text-ink-3"}`}>
      {icon}
      {name}
    </span>
    <div className="flex min-w-0 flex-1 items-center justify-end gap-1 overflow-hidden">
      <AnimatePresence initial={false}>
        {tasks.slice(-6).map((t) => (
          <motion.span
            key={t.id}
            layout
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 14 }}
            className={`grid h-6 shrink-0 place-items-center rounded px-1.5 font-mono text-[10px] ${
              t.state === "dead"
                ? "bg-err/20 text-err"
                : t.state === "unacked"
                  ? "bg-warn/20 text-warn"
                  : "bg-accent/25 text-accent-strong"
            }`}
          >
            T{t.id}
          </motion.span>
        ))}
      </AnimatePresence>
    </div>
  </div>
);

export const RabbitSim: React.FC = () => {
  const { busy, logs, setLogs, log, sleep, send, packets, landed, run } = useSim();
  const [notif, setNotif] = useState<Task[]>([]);
  const [ship, setShip] = useState<Task[]>([]);
  const [dlq, setDlq] = useState<Task[]>([]);
  const [counter, setCounter] = useState(0);
  const [stats, setStats] = useState({ published: 0, acked: 0, nacked: 0 });
  const [active, setActive] = useState<string[]>([]);
  const [notifFailing, setNotifFailing] = useState(false);

  const on = (...ids: string[]) => setActive(ids);

  const publish = (fail: boolean) =>
    run(async () => {
      const id = counter + 1;
      setCounter(id);
      on("producer");
      log("INFO", `producer → basic.publish Task-${id} to exchange "orders.fanout"`);
      await send(PRODUCER, EXCHANGE, "bg-accent text-accent");
      on("exchange");
      setStats((s) => ({ ...s, published: s.published + 1 }));
      log("INFO", `exchange → fanout: copy to notifications_queue & shipping_queue`);
      await Promise.all([
        send(EXCHANGE, [Q_X[0] - 5, NOTIF_Y], "bg-accent text-accent"),
        send(EXCHANGE, [Q_X[0] - 5, SHIP_Y], "bg-accent text-accent"),
      ]);
      setNotif((q) => [...q, { id, state: "ready" }]);
      setShip((q) => [...q, { id, state: "ready" }]);
      on();
      await sleep(400);

      // Workers prefetch (unacked) and process.
      setNotif((q) => q.map((t) => (t.id === id ? { ...t, state: "unacked" } : t)));
      setShip((q) => q.map((t) => (t.id === id ? { ...t, state: "unacked" } : t)));
      log("INFO", `workers  ← deliver Task-${id} (prefetch=1, unacked)`);
      await Promise.all([send([Q_X[1] + 5, NOTIF_Y], W_NOTIF, "bg-async text-async"), send([Q_X[1] + 5, SHIP_Y], W_SHIP, "bg-async text-async")]);
      on("wNotif", "wShip");
      await sleep(600);

      setShip((q) => q.filter((t) => t.id !== id));
      log("OK", `worker-shipping ✓ basic.ack Task-${id}`);

      if (!fail) {
        setNotif((q) => q.filter((t) => t.id !== id));
        log("OK", `worker-notification ✓ basic.ack Task-${id}`);
        setStats((s) => ({ ...s, acked: s.acked + 2 }));
      } else {
        setNotifFailing(true);
        log("ERROR", `worker-notification ✕ SMTP timeout — basic.nack(requeue=false)`);
        setStats((s) => ({ ...s, acked: s.acked + 1, nacked: s.nacked + 1 }));
        await sleep(450);
        setNotif((q) => q.filter((t) => t.id !== id));
        log("WARN", `rabbitmq → dead-letter exchange routes Task-${id} to dead_letter_queue`);
        await send(W_NOTIF, [Q_X[1] + 5, DLQ_Y], "bg-err text-err");
        setDlq((q) => [...q, { id, state: "dead" }]);
        setNotifFailing(false);
      }
      await sleep(300);
      on();
    });

  const reset = () => {
    setNotif([]);
    setShip([]);
    setDlq([]);
    setStats({ published: 0, acked: 0, nacked: 0 });
    setLogs([]);
  };

  return (
    <SimSection
      id="queue"
      path="/simulate/queue"
      title="RabbitMQ fan-out & dead-lettering"
      lede="One published task is copied by a fanout exchange to two queues. Workers acknowledge what they finish; a task a worker rejects is routed to a dead-letter queue instead of vanishing."
      controls={
        <>
          <Button variant="primary" icon={Send} onClick={() => publish(false)} disabled={busy}>
            Publish task
          </Button>
          <Button icon={Bug} onClick={() => publish(true)} disabled={busy}>
            Publish failing task
          </Button>
          <Button variant="ghost" icon={RotateCcw} onClick={reset} disabled={busy} aria-label="Reset RabbitMQ simulation">
            Reset
          </Button>
        </>
      }
      stage={
        <Stage
          packets={packets}
          onLanded={landed}
          height="h-[360px]"
          label="A producer publishes to a fanout exchange that copies each task into a notifications queue and a shipping queue, each consumed by a worker, with a dead-letter queue below"
        >
          <Wire from={PRODUCER} to={EXCHANGE} />
          <Wire from={EXCHANGE} to={[Q_X[0] - 6, NOTIF_Y]} />
          <Wire from={EXCHANGE} to={[Q_X[0] - 6, SHIP_Y]} />
          <Wire from={[Q_X[1] + 6, NOTIF_Y]} to={W_NOTIF} />
          <Wire from={[Q_X[1] + 6, SHIP_Y]} to={W_SHIP} />
          <Wire from={W_NOTIF} to={[Q_X[1] + 6, DLQ_Y]} dashed />
          <StageNode x={PRODUCER[0]} y={PRODUCER[1]} label="Producer" sub="order-api" icon={Server} active={active.includes("producer")} />
          <StageNode x={EXCHANGE[0]} y={EXCHANGE[1]} label="Exchange" sub="fanout" icon={Shuffle} active={active.includes("exchange")} />
          <Queue y={NOTIF_Y} name="notifications_q" tasks={notif} icon={<Bell size={11} aria-hidden="true" />} />
          <Queue y={SHIP_Y} name="shipping_q" tasks={ship} icon={<Truck size={11} aria-hidden="true" />} />
          <Queue y={DLQ_Y} name="dead_letter_q" tasks={dlq} dead icon={<Bug size={11} aria-hidden="true" />} />
          <StageNode
            x={W_NOTIF[0]}
            y={W_NOTIF[1]}
            label="Worker A"
            sub="notification"
            icon={Cpu}
            active={active.includes("wNotif")}
            tone={notifFailing ? "err" : "ok"}
            badge={notifFailing && <span className="font-mono text-[10px] font-bold text-err">NACK</span>}
          />
          <StageNode x={W_SHIP[0]} y={W_SHIP[1]} label="Worker B" sub="shipping" icon={Cpu} active={active.includes("wShip")} tone="ok" />
        </Stage>
      }
      stats={
        <StatGrid
          items={[
            { label: "published", value: stats.published },
            { label: "acked deliveries", value: stats.acked, tone: "text-ok" },
            { label: "nacked", value: stats.nacked, tone: stats.nacked ? "text-err" : "text-ink" },
            { label: "in DLQ", value: dlq.length, tone: dlq.length ? "text-err" : "text-ink" },
          ]}
        />
      }
      logs={<LogStream logs={logs} empty="$ queues are idle — publish a task" />}
      translation="An exchange decides which queue a message goes to. When a worker can't process a message even after retrying, it goes to a dead-letter queue instead of vanishing — so nothing gets silently lost."
    />
  );
};
