import React, { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "../hooks/motion";
import { RotateCcw } from "lucide-react";
import { education, profile } from "../data/content";

type Tok = { t: string; c?: "key" | "str" | "num" | "bool" | "punc" | "dim" | "ok" };

const COMMAND = "curl -s localhost:8080/api/v1/engineer";

const k = (t: string): Tok => ({ t: `"${t}"`, c: "key" });
const s = (t: string): Tok => ({ t: `"${t}"`, c: "str" });
const p = (t: string): Tok => ({ t, c: "punc" });

const strList = (items: string[]): Tok[] =>
  items.flatMap((it, i) => [s(it), ...(i < items.length - 1 ? [p(", ")] : [])]);

const RESPONSE: Tok[][] = [
  [{ t: "HTTP/1.1 ", c: "dim" }, { t: "200 OK", c: "ok" }, { t: "  content-type: application/json", c: "dim" }],
  [p("{")],
  [{ t: "  " }, k("name"), p(": "), s(profile.name), p(",")],
  [{ t: "  " }, k("role"), p(": "), s(profile.role), p(",")],
  [{ t: "  " }, k("education"), p(": {")],
  [{ t: "    " }, k("college"), p(": "), s(education.college), p(",")],
  [{ t: "    " }, k("year"), p(": "), s("final"), p(", "), k("cgpa"), p(": "), { t: education.cgpa, c: "num" }],
  [{ t: "  " }, p("},")],
  [{ t: "  " }, k("stack"), p(": ["), ...strList(["Java", "Spring Boot", "PostgreSQL"]), p(",")],
  [{ t: "            " }, ...strList(["Redis", "RabbitMQ", "Kafka"]), p("],")],
  [{ t: "  " }, k("focus"), p(": ["), ...strList(["distributed systems", "event-driven"]), p("],")],
  [{ t: "  " }, k("openToWork"), p(": "), { t: "true", c: "bool" }],
  [p("}")],
];

const color: Record<NonNullable<Tok["c"]>, string> = {
  key: "text-info",
  str: "text-accent",
  num: "text-mutation",
  bool: "text-mutation",
  punc: "text-ink-3",
  dim: "text-ink-3",
  ok: "text-ok font-semibold",
};

export const HeroTerminal: React.FC = () => {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const inView = useInView(box, { once: true, rootMargin: "-80px" });
  const [typed, setTyped] = useState(0);
  const [lines, setLines] = useState(0);
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setTyped(COMMAND.length);
      setLines(RESPONSE.length);
      return;
    }
    setTyped(0);
    setLines(0);
    let i = 0;
    let l = 0;
    let timer: ReturnType<typeof setTimeout>;
    const typeNext = () => {
      i++;
      setTyped(i);
      if (i < COMMAND.length) timer = setTimeout(typeNext, 28 + Math.random() * 30);
      else timer = setTimeout(streamNext, 420);
    };
    const streamNext = () => {
      l++;
      setLines(l);
      if (l < RESPONSE.length) timer = setTimeout(streamNext, 70);
    };
    timer = setTimeout(typeNext, 400);
    return () => clearTimeout(timer);
  }, [inView, reduce, run]);

  const done = lines >= RESPONSE.length;

  return (
    <div ref={box} className="panel corners h-full overflow-hidden">
      <div className="flex items-center justify-between border-b border-line bg-surface/70 px-4 py-2.5">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-err/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-warn/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-ok/70" />
        </div>
        <span className="font-mono text-[11px] text-ink-3">zsh — api/v1/engineer</span>
        <button
          type="button"
          onClick={() => setRun((r) => r + 1)}
          disabled={!done}
          className="grid h-7 w-7 place-items-center rounded-md text-ink-3 transition-colors hover:bg-surface-3 hover:text-ink disabled:opacity-0"
          aria-label="Replay request"
        >
          <RotateCcw size={13} />
        </button>
      </div>
      <pre
        className="m-0 min-h-[340px] overflow-x-auto p-4 font-mono text-[11px] leading-[1.7] text-ink sm:p-5 sm:text-[13px]"
        aria-label={`Terminal: ${COMMAND} returns a JSON profile of ${profile.name}, ${profile.role}`}
      >
        <code>
          <span className="text-accent">❯ </span>
          <span>{COMMAND.slice(0, typed)}</span>
          {typed < COMMAND.length && <span className="caret ml-px inline-block h-[1.05em] w-[0.55em] translate-y-[3px] bg-accent" />}
          {"\n"}
          {RESPONSE.slice(0, lines).map((line, i) => (
            <span key={i} className="block">
              {line.map((tok, j) => (
                <span key={j} className={tok.c ? color[tok.c] : undefined}>
                  {tok.t}
                </span>
              ))}
            </span>
          ))}
          {done && (
            <span className="block">
              <span className="text-accent">❯ </span>
              <span className="caret inline-block h-[1.05em] w-[0.55em] translate-y-[3px] bg-ink-3" />
            </span>
          )}
        </code>
      </pre>
    </div>
  );
};
