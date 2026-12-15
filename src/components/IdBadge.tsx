import React, { useLayoutEffect, useRef, useState } from "react";
import { Code2, Mail, RotateCw } from "lucide-react";
import { education, profile } from "../data/content";
import { useReducedMotion } from "../hooks/motion";
import { GithubIcon, LinkedinIcon, Monogram } from "./ui/primitives";

/**
 * A lanyard ID badge you can grab, fling and shake.
 *
 * Physics is a small Verlet simulation: the strap is a chain of points pinned
 * above the header, and the card is two heavier points (its clip ring and its
 * bottom edge) so it can swing and rotate. Dragging pins the grabbed spot to
 * the pointer; releasing keeps the velocity, so a flick sends it swinging.
 * The card itself stays real DOM (crisp text, working links) and only its
 * transform changes per frame. The loop sleeps once the badge is still,
 * pauses off-screen, and reduced motion shows it hanging at rest.
 */

const SEGMENTS = 9;
const CLIP = 30; // px from the clip ring down to the card's top edge
const GRAVITY = 5200; // px/s² (a snappier swing than true scale)
const RETAIN_PER_SECOND = 0.42; // velocity kept after one second: a few visible swings, then rest
const STEP = 1 / 180; // fixed physics timestep; variable steps make the strap stretch and jitter
const ITERATIONS = 14;
const W_ROPE = 1;
const W_CARD = 0.3; // card points are heavier than strap points

interface P {
  x: number;
  y: number;
  px: number;
  py: number;
  w: number;
}

/** Deterministic barcode widths from a string. */
const bars = (seed: string) => {
  let h = 2166136261;
  const out: number[] = [];
  for (let i = 0; i < 46; i++) {
    h ^= seed.charCodeAt(i % seed.length) + i;
    h = Math.imul(h, 16777619);
    out.push(1 + ((h >>> 0) % 3));
  }
  return out;
};
const BARS = bars(`${profile.name}${education.cgpa}`);

const Barcode: React.FC<{ className?: string }> = ({ className = "" }) => (
  <div className={`flex h-9 items-stretch gap-[2px] ${className}`} aria-hidden="true">
    {BARS.map((b, i) => (
      <span key={i} className={i % 2 ? "bg-transparent" : "bg-ink/70"} style={{ width: b }} />
    ))}
  </div>
);

const SERVICES = [
  ["gateway-service", "/"],
  ["identity-service", "/about"],
  ["catalog-service", "/projects"],
  ["messaging-service", "/contact"],
];

export const IdBadge: React.FC = () => {
  const reduced = useReducedMotion();
  const wrap = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const strap = useRef<SVGPathElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const pin = useRef<SVGGElement>(null);
  const shakeRef = useRef<() => void>(() => {});
  const [flipped, setFlipped] = useState(false);
  const [size, setSize] = useState({ w: 380, h: 560 });

  useLayoutEffect(() => {
    const w = wrap.current;
    const el = card.current;
    if (!w || !el) return;

    let pts: P[] = [];
    let seg = 20;
    let D = 400;
    let hole = { x: 176, y: -CLIP };
    let drag: null | { s: number; lateral: number; tx: number; ty: number; id: number } = null;
    let running = false;
    let raf = 0;
    let still = 0;
    let last = 0;
    let tilt = 0;
    let lastTx = 0;
    let visible = true;
    let kicked = false;

    /* Rendering: only transforms and one SVG path change per frame. */
    const paint = () => {
      if (pts.length < 2) return;
      const T = pts[SEGMENTS];
      const B = pts[SEGMENTS + 1];
      const angle = -Math.atan2(B.x - T.x, B.y - T.y);
      const vx = T.x - lastTx;
      lastTx = T.x;
      tilt += (Math.max(-26, Math.min(26, vx * 2.2)) - tilt) * 0.18;
      el.style.transform = `translate3d(${T.x - hole.x}px, ${T.y - hole.y}px, 0) rotate(${angle}rad) rotateY(${tilt}deg)`;
      el.style.setProperty("--sheen", `${50 + angle * 120 + tilt * 2}%`);
      let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
      for (let i = 1; i < SEGMENTS; i++) {
        const mx = (pts[i].x + pts[i + 1].x) / 2;
        const my = (pts[i].y + pts[i + 1].y) / 2;
        d += ` Q ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
      }
      d += ` L ${T.x.toFixed(1)} ${T.y.toFixed(1)}`;
      strap.current?.setAttribute("d", d);
      ring.current?.setAttribute("cx", T.x.toFixed(1));
      ring.current?.setAttribute("cy", T.y.toFixed(1));
    };

    /* Physics */
    const constrain = (a: P, b: P, rest: number) => {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      const wsum = a.w + b.w;
      if (!wsum) return;
      const k = (dist - rest) / dist / wsum;
      a.x += dx * k * a.w;
      a.y += dy * k * a.w;
      b.x -= dx * k * b.w;
      b.y -= dy * k * b.w;
    };

    const step = (dt: number) => {
      const T = pts[SEGMENTS];
      const B = pts[SEGMENTS + 1];
      const damping = Math.pow(RETAIN_PER_SECOND, dt); // frame-rate independent
      for (const p of pts) {
        if (!p.w) continue;
        const vx = (p.x - p.px) * damping;
        const vy = (p.y - p.py) * damping;
        p.px = p.x;
        p.py = p.y;
        p.x += vx;
        p.y += vy + GRAVITY * dt * dt;
      }
      for (let it = 0; it < ITERATIONS; it++) {
        if (drag) {
          // Move the grabbed spot to the pointer, sharing the move between clip ring and bottom edge.
          const ax = B.x - T.x;
          const ay = B.y - T.y;
          const len = Math.hypot(ax, ay) || 1;
          const cx = T.x + ax * drag.s + (-ay / len) * drag.lateral;
          const cy = T.y + ay * drag.s + (ax / len) * drag.lateral;
          const ex = drag.tx - cx;
          const ey = drag.ty - cy;
          const norm = (1 - drag.s) ** 2 + drag.s ** 2;
          const a = (1 - drag.s) / norm;
          const b = drag.s / norm;
          T.x += ex * a;
          T.y += ey * a;
          B.x += ex * b;
          B.y += ey * b;
        }
        for (let i = 0; i < SEGMENTS; i++) constrain(pts[i], pts[i + 1], seg);
        constrain(T, B, D);
      }
    };

    let acc = 0;
    const frame = (now: number) => {
      acc += Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
      last = now;
      while (acc >= STEP) {
        step(STEP);
        acc -= STEP;
      }
      paint();
      let motion = 0;
      for (const p of pts) motion = Math.max(motion, Math.abs(p.x - p.px) + Math.abs(p.y - p.py));
      still = !drag && motion < 0.02 ? still + 1 : 0;
      if (still > 40 || !visible) {
        running = false;
        last = 0;
        return;
      }
      raf = requestAnimationFrame(frame);
    };

    const wake = () => {
      if (reduced || running || !pts.length) return;
      running = true;
      still = 0;
      last = 0;
      raf = requestAnimationFrame(frame);
    };

    /* Layout: measure, then hang the chain at rest. */
    const build = () => {
      const W = w.clientWidth;
      const cw = el.offsetWidth;
      const ch = el.offsetHeight;
      const rise = window.matchMedia("(min-width: 1024px)").matches ? 190 : 56; // strap anchor above the badge
      const restHoleY = 34;
      hole = { x: cw / 2, y: -CLIP };
      seg = (restHoleY + rise) / SEGMENTS;
      D = CLIP + ch;
      pts = [];
      for (let i = 0; i <= SEGMENTS; i++) {
        const y = -rise + i * seg;
        pts.push({ x: W / 2, y, px: W / 2, py: y, w: i === 0 ? 0 : i === SEGMENTS ? W_CARD : W_ROPE });
      }
      const by = restHoleY + D;
      pts.push({ x: W / 2, y: by, px: W / 2, py: by, w: W_CARD });
      lastTx = W / 2;
      pin.current?.setAttribute("transform", `translate(${W / 2} ${-rise})`);
      setSize((prev) => {
        const next = { w: W, h: restHoleY + CLIP + ch + 40 };
        return prev.w === next.w && prev.h === next.h ? prev : next;
      });
      paint();
    };

    /* Pointer */
    const local = (e: PointerEvent) => {
      const r = w.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onDown = (e: PointerEvent) => {
      if (reduced || (e.target as HTMLElement).closest("a, button") || !pts.length) return;
      const { x, y } = local(e);
      const T = pts[SEGMENTS];
      const B = pts[SEGMENTS + 1];
      const ax = B.x - T.x;
      const ay = B.y - T.y;
      const len = Math.hypot(ax, ay) || 1;
      const along = ((x - T.x) * ax + (y - T.y) * ay) / (len * len);
      const lateral = ((x - T.x) * -ay + (y - T.y) * ax) / len;
      drag = { s: Math.max(0.05, Math.min(1, along)), lateral, tx: x, ty: y, id: e.pointerId };
      el.setPointerCapture(e.pointerId);
      wake();
    };
    const onMove = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) return;
      const { x, y } = local(e);
      drag.tx = x;
      drag.ty = y;
    };
    const onUp = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) return;
      drag = null;
      wake();
    };

    /* The page scrolling nudges the badge; it swings in the first time it is seen. */
    let lastY = window.scrollY;
    const onScroll = () => {
      const dy = window.scrollY - lastY;
      lastY = window.scrollY;
      if (!visible || !pts.length || drag) return;
      pts[SEGMENTS + 1].px += Math.max(-1.2, Math.min(1.2, dy * 0.015));
      wake();
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (!visible || reduced) return;
      if (!kicked && pts.length) {
        kicked = true;
        // Velocities are per physics step (~1/180 s), so these are small numbers.
        pts[SEGMENTS].px -= 1.2;
        pts[SEGMENTS + 1].px -= 3.2;
      }
      wake();
    });

    shakeRef.current = () => {
      if (reduced || !pts.length) return;
      pts[SEGMENTS + 1].px += 4.5;
      pts[SEGMENTS].px += 1.4;
      wake();
    };

    build();
    const ro = new ResizeObserver(() => {
      build();
      wake();
    });
    ro.observe(w);
    ro.observe(el);
    io.observe(w);
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    if (!reduced) window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      window.removeEventListener("scroll", onScroll);
    };
  }, [reduced]);

  const strapText = "SANJAI L · BACKEND RUNTIME · ";

  return (
    <div className="relative">
      <div ref={wrap} className="relative mx-auto w-full max-w-[400px] [perspective:1400px]" style={{ height: size.h }}>
        {/* Strap */}
        <svg className="pointer-events-none absolute left-0 top-0 overflow-visible" width={size.w} height={size.h} aria-hidden="true">
          <defs>
            <linearGradient id="strap-fill" x1="0" x2="1">
              <stop offset="0" stopColor="#5d6b48" />
              <stop offset="0.5" stopColor="#9db378" />
              <stop offset="1" stopColor="#5d6b48" />
            </linearGradient>
          </defs>
          <defs>
            <path ref={strap} id="badge-strap" />
          </defs>
          <use href="#badge-strap" fill="none" stroke="rgb(0 0 0 / 0.45)" strokeWidth="22" strokeLinecap="round" transform="translate(2 4)" />
          <use href="#badge-strap" fill="none" stroke="url(#strap-fill)" strokeWidth="18" strokeLinecap="round" />
          <text fontFamily="'JetBrains Mono', monospace" fontSize="8.5" fontWeight="600" letterSpacing="1.5" fill="#0b100c" dy="3">
            <textPath href="#badge-strap" startOffset="0">
              {strapText.repeat(6)}
            </textPath>
          </text>
          <circle ref={ring} r="7.5" fill="none" stroke="#c9cfc3" strokeWidth="3" />
          {/* The pin the strap hangs from (hidden under the header edge on wide screens) */}
          <g ref={pin}>
            <circle r="9" fill="#2a332c" stroke="#8f978a" strokeWidth="1.5" />
            <circle r="3.2" fill="#d9ded3" />
          </g>
        </svg>

        {/* Card */}
        <div
          ref={card}
          role="group"
          aria-label={`ID badge for ${profile.name}. Drag to swing it.`}
          className={`absolute left-0 top-0 w-[min(100%,352px)] select-none [transform-style:preserve-3d] ${reduced ? "" : "cursor-grab active:cursor-grabbing"}`}
          style={{ transformOrigin: `50% ${-CLIP}px`, touchAction: "pan-y", willChange: "transform" }}
          onDoubleClick={(e) => !(e.target as HTMLElement).closest("a, button") && setFlipped((f) => !f)}
        >
          {/* Metal clip from the ring down to the card */}
          <div className="absolute left-1/2 -translate-x-1/2" style={{ top: -CLIP + 4, height: CLIP + 10 }} aria-hidden="true">
            <div className="mx-auto h-full w-[18px] rounded-t-md border border-white/25 bg-gradient-to-b from-[#d9ded3] via-[#8f978a] to-[#5f665b] shadow-[0_2px_6px_rgb(0_0_0/0.5)]" />
          </div>

          <div
            className="relative transition-transform duration-700 ease-[var(--ease-out-expo)] [transform-style:preserve-3d]"
            style={{ transform: flipped ? "rotateY(180deg)" : undefined }}
          >
            {/* Front */}
            <div className="badge-face corners relative overflow-hidden [backface-visibility:hidden]">
              <div className="badge-sheen pointer-events-none absolute inset-0" aria-hidden="true" />
              {/* Punched slot */}
              <div className="mx-auto mt-3 h-[7px] w-14 rounded-full bg-bg shadow-[inset_0_1px_3px_rgb(0_0_0/0.9)]" aria-hidden="true" />
              <div className="flex items-center justify-between border-b border-line px-4 pb-3 pt-2.5 font-mono text-[11px] text-ink-3">
                <span>whoami.json</span>
                <span className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 text-ok">
                    <span className="status-dot h-1.5 w-1.5 rounded-full bg-ok" aria-hidden="true" /> online
                  </span>
                  <button
                    type="button"
                    onClick={() => setFlipped(true)}
                    className="grid h-7 w-7 place-items-center rounded-md text-ink-3 transition-colors hover:bg-surface-3 hover:text-ink"
                    aria-label="Flip the badge to its back"
                  >
                    <RotateCw size={13} aria-hidden="true" />
                  </button>
                </span>
              </div>
              <div className="flex items-center gap-4 px-4 py-5">
                <Monogram size={56} className="shrink-0" />
                <div className="min-w-0">
                  <p className="font-display text-2xl font-semibold leading-tight text-ink">{profile.name}</p>
                  <p className="font-mono text-[12px] text-accent">{profile.role}</p>
                </div>
              </div>
              <dl className="divide-y divide-line border-t border-line font-mono text-[12.5px]">
                {[
                  ["college", education.college],
                  ["status", `${education.year} · CGPA ${education.cgpa}`],
                  ["based", profile.location],
                  ["practice", "LeetCode + GitHub, daily"],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 px-4 py-2.5">
                    <dt className="text-ink-3">{k}</dt>
                    <dd className="text-right text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="flex items-end justify-between gap-4 border-t border-line px-4 py-3">
                <Barcode />
                <span className="text-right font-mono text-[10px] leading-tight text-ink-3">
                  ID SL-0816
                  <br />
                  access: all services
                </span>
              </div>
              <div className="grid grid-cols-3 divide-x divide-line border-t border-line">
                {[
                  { href: profile.github, label: "GitHub", icon: <GithubIcon size={16} /> },
                  { href: profile.leetcode, label: "LeetCode", icon: <Code2 size={16} aria-hidden="true" /> },
                  { href: profile.linkedin, label: "LinkedIn", icon: <LinkedinIcon size={16} /> },
                ].map((l) => (
                  <a
                    key={l.label}
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    tabIndex={flipped ? -1 : 0}
                    className="flex min-h-12 items-center justify-center gap-2 text-[13px] text-ink-2 transition-colors hover:bg-surface-3 hover:text-accent"
                  >
                    {l.icon} {l.label}
                  </a>
                ))}
              </div>
            </div>

            {/* Back */}
            <div
              className="badge-face corners absolute inset-0 flex flex-col overflow-hidden [backface-visibility:hidden] [transform:rotateY(180deg)]"
              aria-hidden={!flipped}
            >
              <div className="badge-sheen pointer-events-none absolute inset-0" aria-hidden="true" />
              <div className="mx-auto mt-3 h-[7px] w-14 rounded-full bg-bg shadow-[inset_0_1px_3px_rgb(0_0_0/0.9)]" aria-hidden="true" />
              <div className="flex items-center justify-between border-b border-line px-4 pb-3 pt-2.5 font-mono text-[11px] text-ink-3">
                <span>access-pass</span>
                <button
                  type="button"
                  onClick={() => setFlipped(false)}
                  tabIndex={flipped ? 0 : -1}
                  className="grid h-7 w-7 place-items-center rounded-md text-ink-3 transition-colors hover:bg-surface-3 hover:text-ink"
                  aria-label="Flip the badge to its front"
                >
                  <RotateCw size={13} aria-hidden="true" />
                </button>
              </div>
              <div className="flex flex-1 flex-col justify-between gap-5 p-5">
                <div>
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-accent">backend.runtime · v3</p>
                  <p className="mt-2 font-display text-[1.7rem] font-semibold leading-tight text-ink">Cleared for all services</p>
                </div>
                <ul className="space-y-2 font-mono text-[12px]">
                  {SERVICES.map(([name, path]) => (
                    <li key={name} className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 text-ink-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-ok" aria-hidden="true" /> {name}
                      </span>
                      <span className="text-ink-3">{path}</span>
                    </li>
                  ))}
                </ul>
                <div className="rounded-xl border border-dashed border-line-strong p-3 font-mono text-[11px] leading-relaxed text-ink-3">
                  <span className="text-ink-2">valid until:</span> hired
                  <br />
                  <span className="text-ink-2">if found, return to:</span>
                  <a
                    href={`mailto:${profile.email}`}
                    tabIndex={flipped ? 0 : -1}
                    className="mt-1 flex items-center gap-1.5 text-accent hover:underline"
                  >
                    <Mail size={12} aria-hidden="true" /> {profile.email}
                  </a>
                </div>
                <Barcode className="opacity-80" />
              </div>
            </div>
          </div>
        </div>
      </div>
      {!reduced && (
        <p className="mt-2 flex items-center justify-center gap-2 font-mono text-[11px] text-ink-3">
          <span>drag it · fling it · double-click to flip</span>
          <button type="button" onClick={() => shakeRef.current()} className="rounded-md px-1.5 py-0.5 text-ink-2 underline-offset-4 hover:text-accent hover:underline">
            shake
          </button>
        </p>
      )}
    </div>
  );
};
