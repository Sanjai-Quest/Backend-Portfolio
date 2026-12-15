import React, { useId, useMemo } from "react";
import { useReducedMotion } from "framer-motion";
import type { Diagram, DiagramNode, EdgeKind, NodeTone } from "../data/diagrams";

const TONE: Record<NodeTone, { stroke: string; label: string; dashed?: boolean }> = {
  client: { stroke: "var(--color-ink-3)", label: "var(--color-ink-2)" },
  gateway: { stroke: "var(--color-accent)", label: "var(--color-ink)" },
  service: { stroke: "var(--color-info)", label: "var(--color-ink)" },
  data: { stroke: "var(--color-mutation)", label: "var(--color-ink)" },
  broker: { stroke: "var(--color-async)", label: "var(--color-ink)" },
  worker: { stroke: "var(--color-info)", label: "var(--color-ink)" },
  ai: { stroke: "var(--color-ok)", label: "var(--color-ink)" },
  external: { stroke: "var(--color-err)", label: "var(--color-ink-2)", dashed: true },
  observe: { stroke: "var(--color-err)", label: "var(--color-err)", dashed: true },
};

const EDGE: Record<EdgeKind, { color: string; label: string; dashed?: boolean }> = {
  sync: { color: "var(--color-ink-3)", label: "sync call" },
  publish: { color: "var(--color-accent)", label: "async publish / delegate" },
  consume: { color: "var(--color-async)", label: "async consume" },
  external: { color: "var(--color-err)", label: "external API", dashed: true },
  bus: { color: "var(--color-ink-3)", label: "bus" },
};

/** Length of an orthogonal "M x y H .. V .." path, used to pace packets evenly. */
function pathLength(d: string): number {
  const tokens = d.trim().split(/\s+/);
  let x = 0;
  let y = 0;
  let len = 0;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t === "M") {
      x = Number(tokens[++i]);
      y = Number(tokens[++i]);
    } else if (t === "H") {
      const nx = Number(tokens[++i]);
      len += Math.abs(nx - x);
      x = nx;
    } else if (t === "V") {
      const ny = Number(tokens[++i]);
      len += Math.abs(ny - y);
      y = ny;
    }
  }
  return len;
}

interface ArchDiagramProps {
  diagram: Diagram;
  label: string;
  selectedId?: string | null;
  onSelect?: (node: DiagramNode) => void;
  minWidth?: number;
  showLegend?: boolean;
}

export const ArchDiagram: React.FC<ArchDiagramProps> = ({
  diagram,
  label,
  selectedId,
  onSelect,
  minWidth = 560,
  showLegend = true,
}) => {
  const reduce = useReducedMotion();
  const uid = useId().replace(/:/g, "");
  const edges = useMemo(() => diagram.edges.map((e) => ({ ...e, len: pathLength(e.d) })), [diagram]);

  return (
    <figure className="m-0">
      <div className="-mx-1 overflow-x-auto px-1 pb-1">
        <svg
          viewBox={`0 0 ${diagram.width} ${diagram.height}`}
          role="img"
          aria-label={label}
          className="mx-auto block h-auto w-full"
          style={{ minWidth, maxWidth: diagram.width * 1.45 }}
        >
          <defs>
            {(Object.keys(EDGE) as EdgeKind[]).map((k) => (
              <marker
                key={k}
                id={`${uid}-arrow-${k}`}
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path d="M 0 0 L 10 5 L 0 10 z" fill={EDGE[k].color} />
              </marker>
            ))}
            <filter id={`${uid}-glow`} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2.2" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Edges */}
          {edges.map((e, i) => {
            const style = EDGE[e.kind];
            const isAsync = e.kind === "publish" || e.kind === "consume";
            return (
              <path
                key={`e${i}`}
                d={e.d}
                fill="none"
                stroke={style.color}
                strokeOpacity={e.kind === "sync" ? 0.55 : 0.85}
                strokeWidth={1.3}
                strokeDasharray={style.dashed ? "3 3" : undefined}
                className={isAsync && !reduce ? "edge-async" : undefined}
                markerEnd={e.arrow === false ? undefined : `url(#${uid}-arrow-${e.kind})`}
              />
            );
          })}

          {/* Packets travelling along edges */}
          {!reduce &&
            edges.map((e, i) => {
              if (e.packet === false || e.kind === "bus") return null;
              const dur = Math.max(1.2, e.len / 55);
              return (
                <circle key={`p${i}`} r={2.6} fill={EDGE[e.kind].color} filter={`url(#${uid}-glow)`} opacity={0}>
                  <animateMotion dur={`${dur}s`} repeatCount="indefinite" begin={`${(i * 0.37) % 2}s`} path={e.d} />
                  <animate
                    attributeName="opacity"
                    values="0;1;1;0"
                    keyTimes="0;0.1;0.85;1"
                    dur={`${dur}s`}
                    repeatCount="indefinite"
                    begin={`${(i * 0.37) % 2}s`}
                  />
                </circle>
              );
            })}

          {/* Nodes */}
          {diagram.nodes.map((n) => {
            const tone = TONE[n.tone];
            const w = n.w ?? 120;
            const h = n.h ?? 40;
            const interactive = Boolean(onSelect);
            const selected = selectedId === n.id;
            const body = (
              <>
                <rect
                  x={n.x}
                  y={n.y}
                  width={w}
                  height={h}
                  rx={6}
                  fill={selected ? "var(--color-surface-4)" : "var(--color-surface)"}
                  stroke={tone.stroke}
                  strokeOpacity={selected ? 1 : 0.75}
                  strokeWidth={selected ? 1.8 : 1.2}
                  strokeDasharray={tone.dashed ? "3 3" : undefined}
                  className="transition-all duration-200"
                />
                <rect x={n.x} y={n.y + 8} width={2} height={h - 16} rx={1} fill={tone.stroke} />
                <text
                  x={n.x + w / 2}
                  y={n.y + (n.sub ? h / 2 - 2 : h / 2 + 3.5)}
                  textAnchor="middle"
                  fill={tone.label}
                  fontSize={n.label.length > 22 ? 8.6 : 9.6}
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight={700}
                  letterSpacing={0.3}
                >
                  {n.label}
                </text>
                {n.sub && (
                  <text
                    x={n.x + w / 2}
                    y={n.y + h / 2 + 10}
                    textAnchor="middle"
                    fill="var(--color-ink-3)"
                    fontSize={7.6}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {n.sub}
                  </text>
                )}
              </>
            );
            if (!interactive) return <g key={n.id}>{body}</g>;
            return (
              <g
                key={n.id}
                role="button"
                tabIndex={0}
                aria-pressed={selected}
                aria-label={`${n.label.toLowerCase()} — show details`}
                className="cursor-pointer outline-none [&:focus-visible>rect:first-child]:stroke-[2.5]"
                onClick={() => onSelect?.(n)}
                onKeyDown={(ev) => {
                  if (ev.key === "Enter" || ev.key === " ") {
                    ev.preventDefault();
                    onSelect?.(n);
                  }
                }}
              >
                {body}
              </g>
            );
          })}
        </svg>
      </div>

      {showLegend && (
        <figcaption className="mt-4 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[11px] text-ink-3">
          {diagram.legend.map((k) => (
            <span key={k} className="inline-flex items-center gap-2">
              <svg width="22" height="6" aria-hidden="true">
                <line
                  x1="0"
                  y1="3"
                  x2="22"
                  y2="3"
                  stroke={EDGE[k].color}
                  strokeWidth="1.6"
                  strokeDasharray={EDGE[k].dashed || k === "publish" || k === "consume" ? "4 3" : undefined}
                />
              </svg>
              {EDGE[k].label}
            </span>
          ))}
        </figcaption>
      )}
    </figure>
  );
};
