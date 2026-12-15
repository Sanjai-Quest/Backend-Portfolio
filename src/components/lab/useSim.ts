import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../../hooks/motion";

/* -------------------------------------------------------------------------- */
/* Sequencing — cancellable sleeps + packets that resolve when they land       */
/* -------------------------------------------------------------------------- */

export type Level = "INFO" | "WARN" | "ERROR" | "OK";
export interface LogLine {
  id: number;
  ts: string;
  level: Level;
  msg: string;
}

export interface PacketState {
  id: number;
  from: [number, number];
  to: [number, number];
  tone: string;
  duration: number;
}

export class Cancelled extends Error {}

const stamp = () => {
  const d = new Date();
  return `${d.toLocaleTimeString("en-GB", { hour12: false })}.${String(d.getMilliseconds()).padStart(3, "0")}`;
};

export function useSim() {
  const reduce = useReducedMotion();
  const alive = useRef(true);
  const resolvers = useRef(new Map<number, () => void>());
  const seq = useRef(0);
  const [busy, setBusy] = useState(false);
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [packets, setPackets] = useState<PacketState[]>([]);

  useEffect(() => {
    alive.current = true;
    const pending = resolvers.current;
    return () => {
      alive.current = false;
      pending.clear();
    };
  }, []);

  const sleep = useCallback(
    (ms: number) =>
      new Promise<void>((resolve, reject) => {
        setTimeout(() => (alive.current ? resolve() : reject(new Cancelled())), reduce ? Math.min(ms, 60) : ms);
      }),
    [reduce],
  );

  const log = useCallback((level: Level, msg: string) => {
    if (!alive.current) return;
    setLogs((prev) => [...prev.slice(-80), { id: ++seq.current, ts: stamp(), level, msg }]);
  }, []);

  /** Animate a packet between two stage coordinates (percentages). */
  const send = useCallback(
    (from: [number, number], to: [number, number], tone = "bg-accent", duration = 0.65) => {
      if (reduce) return Promise.resolve();
      return new Promise<void>((resolve, reject) => {
        if (!alive.current) return reject(new Cancelled());
        const id = ++seq.current;
        resolvers.current.set(id, () => {
          resolvers.current.delete(id);
          setPackets((ps) => ps.filter((p) => p.id !== id));
          if (alive.current) resolve();
          else reject(new Cancelled());
        });
        setPackets((ps) => [...ps, { id, from, to, tone, duration }]);
      });
    },
    [reduce],
  );

  const landed = useCallback((id: number) => resolvers.current.get(id)?.(), []);

  /** Run a scripted sequence; ignores clicks while one is in flight. */
  const run = useCallback(
    async (script: () => Promise<void>) => {
      if (busy) return;
      setBusy(true);
      try {
        await script();
      } catch (e) {
        if (!(e instanceof Cancelled)) throw e;
      } finally {
        if (alive.current) setBusy(false);
      }
    },
    [busy],
  );

  return { busy, logs, setLogs, log, sleep, send, packets, landed, run, reduce };
}

