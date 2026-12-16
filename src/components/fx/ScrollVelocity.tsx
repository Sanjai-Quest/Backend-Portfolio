import React, { useEffect, useRef } from "react";
import { useReducedMotion } from "../../hooks/motion";

/**
 * Two marquee rows that drift in opposite directions and speed up with scroll
 * velocity, flipping direction when you scroll back up (after ReactBits' Scroll
 * Velocity). The loop runs only while the strip is on screen.
 */
export const ScrollVelocity: React.FC<{ rows: string[][]; className?: string }> = ({ rows, className = "" }) => {
  const root = useRef<HTMLDivElement>(null);
  const tracks = useRef<(HTMLDivElement | null)[]>([]);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = root.current;
    if (!el || reduce) return;
    const pos = rows.map(() => 0);
    let frame = 0;
    let last = 0;
    let lastY = window.scrollY;
    let vel = 0;
    let dir = 1;
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const y = window.scrollY;
      const v = (y - lastY) / Math.max(dt, 1 / 120);
      lastY = y;
      if (Math.abs(v) > 30) dir = v > 0 ? 1 : -1;
      vel += (Math.min(1800, Math.abs(v)) - vel) * Math.min(1, dt * 6);
      const speed = (2.2 + vel / 220) * dir; // % of one copy per second
      tracks.current.forEach((t, i) => {
        if (!t) return;
        pos[i] = (((pos[i] + speed * dt * (i % 2 ? -1 : 1)) % 50) + 50) % 50;
        t.style.transform = `translate3d(${-pos[i]}%, 0, 0)`;
      });
    };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      lastY = window.scrollY;
      if (e.isIntersecting) frame = requestAnimationFrame(loop);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [rows, reduce]);

  return (
    <div ref={root} className={`overflow-hidden ${className}`} aria-hidden="true">
      {rows.map((words, i) => (
        <div key={i} ref={(t) => void (tracks.current[i] = t)} className="flex w-max will-change-transform">
          {[0, 1].map((copy) => (
            <span key={copy} className="flex shrink-0 items-center">
              {words.map((w) => (
                <span key={w} className="flex items-center">
                  <span className="px-5 md:px-7">{w}</span>
                  <span className="h-2 w-2 rotate-45 bg-accent/70" />
                </span>
              ))}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
};
