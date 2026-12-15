import React, { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../hooks/motion";

/**
 * A jet that flies down the milestones timeline as you scroll and parks at the
 * last milestone reached so far (the one before the `current` item). The
 * remaining leg to the destination is drawn dashed: not flown yet.
 *
 * Render it inside the timeline's positioned <ol>. Each timeline marker must
 * carry `data-marker`. Only transforms change per frame, no layout writes.
 */

interface Layout {
  first: number; // y of the first marker centre
  stop: number; // y where the plane parks
  last: number; // y of the destination marker centre
  marks: number[]; // y of every marker centre
}

/** Fraction of the viewport height the plane tries to sit at. */
const ANCHOR = 0.55;

const Jet: React.FC = () => (
  <svg viewBox="0 0 32 32" width="100%" height="100%" aria-hidden="true">
    <defs>
      <linearGradient id="jet-body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#e9f5d4" />
        <stop offset="1" stopColor="#b7d18d" />
      </linearGradient>
    </defs>
    {/* Nose points up in the artwork; the wrapper rotates it to fly downward. */}
    <path
      fill="url(#jet-body)"
      stroke="#080b09"
      strokeWidth="0.9"
      strokeLinejoin="round"
      d="M16 1.5c1.2 0 2 1.5 2 3.5v7.2l11 6.8v2.9l-11-3.4v6.1l3.4 2.6v2.3L16 28l-5.4 1.5v-2.3L14 24.6v-6.1L3 21.9V19l11-6.8V5c0-2 .8-3.5 2-3.5z"
    />
    <path fill="#080b09" opacity="0.35" d="M15.2 6.2h1.6v3.4h-1.6z" />
  </svg>
);

export const FlightPath: React.FC<{
  listRef: React.RefObject<HTMLOListElement | null>;
  /** Index of the marker the plane parks at. */
  stopIndex: number;
  stopLabel: string;
  nextLabel: string;
}> = ({ listRef, stopIndex, stopLabel, nextLabel }) => {
  const reduced = useReducedMotion();
  const [layout, setLayout] = useState<Layout | null>(null);
  const planeRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<HTMLSpanElement>(null);

  /* Measure marker positions; re-measure whenever the list resizes (lazy images, fonts).
     A passive effect, because the parent <ol>'s ref is attached after a child's layout effects. */
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const top = list.getBoundingClientRect().top;
      const marks = [...list.querySelectorAll<HTMLElement>("[data-marker]")].map((m) => {
        const r = m.getBoundingClientRect();
        return r.top - top + r.height / 2;
      });
      if (marks.length < 2) return;
      const stop = marks[Math.min(stopIndex, marks.length - 1)];
      setLayout((prev) =>
        prev && prev.first === marks[0] && prev.stop === stop && prev.last === marks[marks.length - 1]
          ? prev
          : { first: marks[0], stop, last: marks[marks.length - 1], marks },
      );
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    return () => ro.disconnect();
  }, [listRef, stopIndex]);

  /* Scroll-driven flight. */
  useEffect(() => {
    const list = listRef.current;
    const plane = planeRef.current;
    const trail = trailRef.current;
    if (!list || !plane || !trail || !layout) return;
    const markers = [...list.querySelectorAll<HTMLElement>("[data-marker]")];
    const span = Math.max(1, layout.stop - layout.first);
    let lastY = -1;
    let frame = 0;
    let dir = 1;

    const place = (y: number) => {
      if (y === lastY) return;
      if (lastY >= 0 && Math.abs(y - lastY) > 0.5) dir = y > lastY ? 1 : -1;
      lastY = y;
      const parked = y >= layout.stop - 0.5;
      plane.style.transform = `translate3d(-50%, calc(${y - layout.first}px - 50%), 0)`;
      plane.dataset.dir = parked ? "down" : dir > 0 ? "down" : "up";
      plane.classList.toggle("plane-parked", parked);
      trail.style.transform = `scaleY(${(y - layout.first) / span})`;
      markers.forEach((m, i) => {
        const passed = i <= stopIndex && layout.marks[i] <= y + 1;
        if ((m.dataset.passed === "true") !== passed) m.dataset.passed = String(passed);
      });
    };

    if (reduced) {
      place(layout.stop);
      return;
    }

    const update = () => {
      frame = 0;
      const top = list.getBoundingClientRect().top;
      const target = window.innerHeight * ANCHOR - top;
      place(Math.round(Math.min(layout.stop, Math.max(layout.first, target))));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [layout, listRef, reduced, stopIndex]);

  if (!layout) return null;
  const x = "left-[7.5px] md:left-[167.5px]";

  return (
    <>
      {/* Flown route: base rail, accent contrail, dashed leg still to fly */}
      <span
        aria-hidden="true"
        className={`absolute w-px -translate-x-1/2 bg-line-strong ${x}`}
        style={{ top: layout.first, height: layout.stop - layout.first }}
      />
      <span
        ref={trailRef}
        aria-hidden="true"
        className={`absolute w-[2px] origin-top -translate-x-1/2 rounded-full bg-gradient-to-b from-accent/10 via-accent/60 to-accent shadow-[0_0_12px_rgb(183_209_141/0.55)] ${x}`}
        style={{ top: layout.first, height: layout.stop - layout.first, transform: "scaleY(0)" }}
      />
      <span
        aria-hidden="true"
        className={`absolute w-px -translate-x-1/2 ${x}`}
        style={{
          top: layout.stop,
          height: layout.last - layout.stop,
          backgroundImage: "repeating-linear-gradient(to bottom, rgb(183 209 141 / 0.55) 0 5px, transparent 5px 11px)",
        }}
      />

      {/* The plane */}
      <div
        ref={planeRef}
        aria-hidden="true"
        className={`group/plane pointer-events-none absolute z-20 ${x}`}
        style={{ top: layout.first, transform: "translate3d(-50%, -50%, 0)" }}
      >
        <div className="plane-body relative h-8 w-8 md:h-11 md:w-11">
          <span className="absolute inset-[-8px] rounded-full bg-accent/20 blur-lg" />
          <div className="relative h-full w-full rotate-180 transition-transform duration-500 ease-[var(--ease-out-expo)] group-data-[dir=up]/plane:rotate-0">
            <Jet />
          </div>
        </div>
        {/* Parked tag, desktop: sits in the date column under the date */}
        <div className="absolute right-[calc(100%+14px)] top-12 hidden w-[160px] translate-y-1 text-right opacity-0 transition-all duration-500 group-[.plane-parked]/plane:translate-y-0 group-[.plane-parked]/plane:opacity-100 md:block">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-accent">Holding · {stopLabel}</p>
          <p className="mt-1 text-[12px] leading-snug text-ink-3">Next stop: {nextLabel}</p>
        </div>
      </div>
    </>
  );
};
