import React, { useEffect, useState } from "react";
import { useReducedMotion } from "../../hooks/motion";

/**
 * Formula 1 start sequence: five lights come on one by one, hold, then all go
 * out together. `onOut` fires at "lights out". Reduced motion skips straight to it.
 */
export const StartLights: React.FC<{ onOut?: () => void; className?: string }> = ({ onOut, className = "" }) => {
  const reduce = useReducedMotion();
  const [lit, setLit] = useState(0);

  useEffect(() => {
    if (reduce) {
      onOut?.();
      return;
    }
    const timers: number[] = [];
    for (let i = 1; i <= 5; i++) timers.push(window.setTimeout(() => setLit(i), 250 + i * 420));
    // A real start holds for a random 0.2–3 s; keep it short and a little unpredictable.
    timers.push(
      window.setTimeout(() => {
        setLit(0);
        onOut?.();
      }, 250 + 5 * 420 + 500 + Math.random() * 500),
    );
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce]);

  return (
    <div className={`flex gap-2 sm:gap-3 ${className}`} aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex w-7 flex-col gap-1.5 rounded-md bg-black/80 p-1.5 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.06)] sm:w-9">
          <span className="block h-1 rounded-full bg-white/5" />
          <span className={`f1-lamp ${lit >= i ? "is-on" : ""}`} />
          <span className={`f1-lamp ${lit >= i ? "is-on" : ""}`} />
        </div>
      ))}
    </div>
  );
};
