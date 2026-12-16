import React, { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../../hooks/motion";

const GLYPHS = "!<>-_\\/[]{}=+*^?#ABCDEF0123456789";

/**
 * Text that resolves from random glyphs, left to right (after ReactBits'
 * Decrypted Text). Runs once on mount; screen readers get the real text.
 */
export const DecryptedText: React.FC<{ text: string; className?: string; speed?: number }> = ({ text, className = "", speed = 28 }) => {
  const reduce = useReducedMotion();
  const [out, setOut] = useState(text);
  const done = useRef(false);

  useEffect(() => {
    if (reduce || done.current) return;
    done.current = true;
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      const revealed = Math.floor(i / 2);
      setOut(
        [...text]
          .map((c, k) => (k < revealed || c === " " || c === "/" ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
          .join(""),
      );
      if (revealed >= text.length) window.clearInterval(id);
    }, speed);
    return () => window.clearInterval(id);
  }, [text, reduce, speed]);

  return (
    <span className={className} aria-label={text}>
      <span aria-hidden="true">{out}</span>
    </span>
  );
};
