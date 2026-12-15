import React from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { MethodBadge } from "./ui/primitives";

interface Span {
  service: string;
  method: string;
  path: string;
  summary: string;
  start: number; // % of timeline
  width: number; // % of timeline
  tone: string; // bg-* token class
  depth: number;
}

const SPANS: Span[] = [
  { service: "gateway-service", method: "GET", path: "/", summary: "You are here — overview & proof", start: 0, width: 100, tone: "bg-accent", depth: 0 },
  { service: "identity-service", method: "GET", path: "/about", summary: "Bio, education, internship, timeline", start: 4, width: 26, tone: "bg-info", depth: 1 },
  { service: "catalog-service", method: "GET", path: "/projects", summary: "5 case studies with live architecture", start: 22, width: 38, tone: "bg-ok", depth: 1 },
  { service: "topology-service", method: "GET", path: "/architecture", summary: "Cache, Kafka & RabbitMQ simulations", start: 48, width: 34, tone: "bg-async", depth: 1 },
  { service: "messaging-service", method: "POST", path: "/contact", summary: "A real request — lands in my inbox", start: 78, width: 20, tone: "bg-mutation", depth: 1 },
];

export const TraceWaterfall: React.FC = () => {
  const reduce = useReducedMotion();
  return (
    <div className="panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3 font-mono text-[11px] text-ink-3">
        <span>
          trace <span className="text-ink-2">7f3a9c1e</span> · 5 spans · 1 trace root
        </span>
        <span className="hidden sm:inline">click a span to follow the request</span>
      </div>
      <ol className="divide-y divide-line">
        {SPANS.map((span, i) => (
          <li key={span.path}>
            <Link
              to={span.path}
              className="group grid min-h-16 grid-cols-1 items-center gap-3 px-5 py-4 transition-colors hover:bg-surface-3/60 md:grid-cols-[minmax(0,300px)_1fr_24px] md:gap-6"
            >
              <div className="flex min-w-0 items-center gap-3" style={{ paddingLeft: span.depth * 14 }}>
                {span.depth > 0 && <span aria-hidden="true" className="h-4 w-3 shrink-0 border-b border-l border-line-strong -translate-y-1.5" />}
                <MethodBadge method={span.method} />
                <div className="min-w-0">
                  <div className="truncate font-mono text-[13px] text-ink group-hover:text-accent">
                    {span.service}
                    <span className="text-ink-3"> {span.path}</span>
                  </div>
                  <div className="truncate text-[13px] text-ink-3">{span.summary}</div>
                </div>
              </div>
              <div className="relative h-2.5 rounded-full bg-surface-3/80" aria-hidden="true">
                <motion.div
                  className={`absolute inset-y-0 rounded-full ${span.tone} opacity-80 group-hover:opacity-100`}
                  style={{ left: `${span.start}%` }}
                  initial={reduce ? { width: `${span.width}%` } : { width: 0 }}
                  whileInView={{ width: `${span.width}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.9, delay: 0.15 + i * 0.12, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
              <ArrowUpRight
                size={16}
                aria-hidden="true"
                className="hidden text-ink-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent md:block"
              />
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
};
