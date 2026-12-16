import React, { useEffect, useRef } from "react";

/**
 * Pulls its child toward the pointer when the pointer comes close, then springs
 * back (after ReactBits' Magnet). Fine pointers only; off for reduced motion.
 */
export const Magnet: React.FC<{ children: React.ReactNode; padding?: number; strength?: number; className?: string }> = ({
  children,
  padding = 60,
  strength = 0.28,
  className = "",
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let active = false;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const near = Math.abs(e.clientX - cx) < r.width / 2 + padding && Math.abs(e.clientY - cy) < r.height / 2 + padding;
        if (near) {
          active = true;
          el.style.transition = "transform 0.25s ease-out";
          el.style.transform = `translate3d(${(e.clientX - cx) * strength}px, ${(e.clientY - cy) * strength}px, 0)`;
        } else if (active) {
          active = false;
          el.style.transition = "transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)";
          el.style.transform = "translate3d(0, 0, 0)";
        }
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, [padding, strength]);
  return (
    <span ref={ref} className={`inline-block ${className}`}>
      {children}
    </span>
  );
};
