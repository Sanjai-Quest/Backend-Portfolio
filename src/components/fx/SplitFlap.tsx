import React, { useEffect, useState } from "react";
import { useReducedMotion } from "../../hooks/motion";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

/**
 * Split-flap text, like a timing or departure board: each cell flicks through
 * letters and lands on its own, left to right. Inspired by ReactBits' Split Flap
 * Text; written here with one interval and no dependencies.
 */
export const SplitFlap: React.FC<{
  text: string;
  /** Start flipping when true (e.g. after the start lights go out). */
  play?: boolean;
  className?: string;
  cellClassName?: string;
  stepMs?: number;
}> = ({ text, play = true, className = "", cellClassName = "", stepMs = 55 }) => {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState<string[]>(() => [...text].map((c) => (c === " " ? " " : "·")));
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!play) return;
    const chars = [...text];
    if (reduce) {
      setShown(chars);
      return;
    }
    // Each cell lands a few steps after the one before it.
    const landAt = chars.map((_, i) => 6 + i * 3);
    let step = 0;
    const id = window.setInterval(() => {
      step += 1;
      setShown(chars.map((c, i) => (c === " " || step >= landAt[i] ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])));
      setTick(step);
      if (step >= landAt[landAt.length - 1]) window.clearInterval(id);
    }, stepMs);
    return () => window.clearInterval(id);
  }, [text, play, reduce, stepMs]);

  return (
    <span className={className} aria-label={text} role="text">
      {shown.map((c, i) =>
        c === " " ? (
          <span key={i} aria-hidden="true" className="inline-block w-[0.35em]" />
        ) : (
          <span key={`${i}-${tick % 2}`} aria-hidden="true" className={`flap ${tick > 0 && c !== text[i] ? "is-flipping" : ""} ${cellClassName}`}>
            <span>{c}</span>
          </span>
        ),
      )}
    </span>
  );
};
