import React, { useEffect, useRef } from "react";

/**
 * Hero backdrop: a live "request graph". Services sit on the blueprint grid,
 * joined by orthogonal routes; packets hop from service to service.
 *
 * Built to be cheap: one 2D canvas, the static graph is pre-rendered to an
 * offscreen bitmap, DPR is capped, and the loop only runs while the canvas is
 * on screen and the tab is visible. Reduced motion draws a single still frame.
 */

const GRID = 48;

type Pt = [number, number];
interface GNode {
  x: number;
  y: number;
  edges: number[];
  big: boolean;
}
interface GEdge {
  a: number;
  b: number;
  pts: Pt[];
  len: number;
}
interface Packet {
  edge: number;
  forward: boolean;
  dist: number;
  speed: number;
  color: string;
}

function polyLen(pts: Pt[]) {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]);
  return l;
}

function pointAt(pts: Pt[], d: number): Pt {
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const seg = Math.abs(x1 - x0) + Math.abs(y1 - y0);
    if (d <= seg) {
      const t = seg === 0 ? 0 : d / seg;
      return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
    }
    d -= seg;
  }
  return pts[pts.length - 1];
}

/** Small deterministic PRNG so the graph doesn't reshuffle on every resize. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function build(w: number, h: number) {
  const rand = rng(42);
  const cols = Math.floor(w / GRID);
  const rows = Math.floor(h / GRID);
  const target = Math.max(12, Math.min(38, Math.round((w * h) / 26000)));
  const used = new Set<string>();
  const nodes: GNode[] = [];
  let guard = 0;
  while (nodes.length < target && guard++ < 2000) {
    // Bias toward the right half, where there is no text.
    const c = Math.floor(Math.pow(rand(), 0.6) * (cols - 1)) + 1;
    const r = Math.floor(rand() * (rows - 1)) + 1;
    const key = `${c}:${r}`;
    const near = [`${c + 1}:${r}`, `${c - 1}:${r}`, `${c}:${r + 1}`, `${c}:${r - 1}`].some((k) => used.has(k));
    if (used.has(key) || near) continue;
    used.add(key);
    nodes.push({ x: c * GRID, y: r * GRID, edges: [], big: rand() < 0.18 });
  }
  const edges: GEdge[] = [];
  const linked = new Set<string>();
  nodes.forEach((n, i) => {
    const nearest = nodes
      .map((m, j) => ({ j, d: Math.abs(m.x - n.x) + Math.abs(m.y - n.y) }))
      .filter((o) => o.j !== i)
      .sort((p, q) => p.d - q.d)
      .slice(0, 2);
    for (const { j } of nearest) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (linked.has(key)) continue;
      linked.add(key);
      const m = nodes[j];
      const corner: Pt = rand() < 0.5 ? [m.x, n.y] : [n.x, m.y];
      const pts: Pt[] = [[n.x, n.y], corner, [m.x, m.y]];
      edges.push({ a: i, b: j, pts, len: polyLen(pts) });
      n.edges.push(edges.length - 1);
      m.edges.push(edges.length - 1);
    }
  });
  return { nodes, edges };
}

export const SignalField: React.FC<{ className?: string }> = ({ className = "" }) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const css = getComputedStyle(document.documentElement);
    const accent = css.getPropertyValue("--color-accent").trim() || "#b7d18d";
    const palette = [accent, accent, accent, css.getPropertyValue("--color-async").trim(), css.getPropertyValue("--color-info").trim()];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let graph = build(1, 1);
    let bg: HTMLCanvasElement | null = null;
    let packets: Packet[] = [];
    let frame = 0;
    let last = 0;
    let visible = false;
    const pointer = { x: -9999, y: -9999 };
    const rand = Math.random;

    const spawn = (): Packet => {
      const edge = Math.floor(rand() * graph.edges.length);
      return { edge, forward: rand() < 0.5, dist: 0, speed: 70 + rand() * 90, color: palette[Math.floor(rand() * palette.length)] };
    };

    const renderStatic = () => {
      bg = document.createElement("canvas");
      bg.width = Math.ceil(w * dpr);
      bg.height = Math.ceil(h * dpr);
      const b = bg.getContext("2d")!;
      b.scale(dpr, dpr);
      b.lineWidth = 1;
      b.strokeStyle = "rgba(183, 209, 141, 0.11)";
      b.beginPath();
      for (const e of graph.edges) {
        b.moveTo(e.pts[0][0] + 0.5, e.pts[0][1] + 0.5);
        for (let i = 1; i < e.pts.length; i++) b.lineTo(e.pts[i][0] + 0.5, e.pts[i][1] + 0.5);
      }
      b.stroke();
      for (const n of graph.nodes) {
        if (n.big) {
          b.fillStyle = "rgba(8, 11, 9, 1)";
          b.strokeStyle = "rgba(183, 209, 141, 0.32)";
          b.beginPath();
          b.roundRect(n.x - 7, n.y - 7, 14, 14, 3);
          b.fill();
          b.stroke();
        } else {
          b.fillStyle = "rgba(183, 209, 141, 0.32)";
          b.fillRect(n.x - 2, n.y - 2, 4, 4);
        }
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(1, Math.round(rect.width));
      h = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.ceil(w * dpr);
      canvas.height = Math.ceil(h * dpr);
      graph = build(w, h);
      packets = graph.edges.length ? Array.from({ length: Math.min(14, Math.ceil(graph.edges.length / 2.5)) }, spawn) : [];
      packets.forEach((p) => (p.dist = rand() * graph.edges[p.edge].len));
      renderStatic();
      draw(0);
    };

    const draw = (dt: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (bg) ctx.drawImage(bg, 0, 0, w, h);

      // Services near the pointer light up.
      for (const n of graph.nodes) {
        const d = Math.hypot(n.x - pointer.x, n.y - pointer.y);
        if (d < 170) {
          const a = 1 - d / 170;
          ctx.strokeStyle = `rgba(183, 209, 141, ${0.75 * a})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.roundRect(n.x - 9, n.y - 9, 18, 18, 4);
          ctx.stroke();
        }
      }

      for (const p of packets) {
        const e = graph.edges[p.edge];
        p.dist += p.speed * dt;
        if (p.dist >= e.len) {
          // Hop on: continue from the node we arrived at.
          const at = p.forward ? e.b : e.a;
          const options = graph.nodes[at].edges.filter((x) => x !== p.edge);
          if (options.length && rand() < 0.85) {
            p.edge = options[Math.floor(rand() * options.length)];
            p.forward = graph.edges[p.edge].a === at;
          } else Object.assign(p, spawn());
          p.dist = 0;
          continue;
        }
        const pts = p.forward ? e.pts : [...e.pts].reverse();
        ctx.fillStyle = p.color;
        for (let k = 4; k >= 0; k--) {
          const [x, y] = pointAt(pts, Math.max(0, p.dist - k * 7));
          ctx.globalAlpha = k === 0 ? 1 : 0.32 - k * 0.06;
          ctx.beginPath();
          ctx.arc(x, y, k === 0 ? 2 : 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
        const [hx, hy] = pointAt(pts, p.dist);
        ctx.globalAlpha = 0.14;
        ctx.beginPath();
        ctx.arc(hx, hy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    };

    const loop = (t: number) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
      last = t;
      draw(dt);
      frame = requestAnimationFrame(loop);
    };
    const start = () => {
      if (reduce || frame || !visible || document.hidden) return;
      last = 0;
      frame = requestAnimationFrame(loop);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    let resizeTimer: ReturnType<typeof setTimeout>;
    const ro = new ResizeObserver(() => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 120);
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(canvas);
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVis);
    const host = canvas.parentElement;
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      if (reduce) draw(0);
    };
    const onLeave = () => {
      pointer.x = pointer.y = -9999;
      if (reduce) draw(0);
    };
    host?.addEventListener("pointermove", onMove, { passive: true });
    host?.addEventListener("pointerleave", onLeave);

    resize();

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      clearTimeout(resizeTimer);
      document.removeEventListener("visibilitychange", onVis);
      host?.removeEventListener("pointermove", onMove);
      host?.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
};
