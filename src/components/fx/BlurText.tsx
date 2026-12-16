import React from "react";

/**
 * Letters arrive from a blur, one after another (after ReactBits' Blur Text).
 * Pure CSS, runs once; reduced motion shows the text immediately.
 */
export const BlurText: React.FC<{ text: string; delay?: number; step?: number; className?: string }> = ({ text, delay = 0, step = 55, className = "" }) => (
  <span className={className} aria-label={text} role="text">
    {[...text].map((c, i) =>
      c === " " ? (
        <span key={i} aria-hidden="true">
          {" "}
        </span>
      ) : (
        <span key={i} aria-hidden="true" className="blur-in inline-block" style={{ animationDelay: `${delay + i * step}ms` }}>
          {c}
        </span>
      ),
    )}
  </span>
);
