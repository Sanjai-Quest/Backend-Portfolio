import React from "react";

/** A slowly turning circle of geometric runes (an original design), drawn in SVG. */
export const RuneCircle: React.FC<{ className?: string }> = ({ className = "" }) => {
  const ticks = Array.from({ length: 36 }, (_, i) => i);
  const glyphs = Array.from({ length: 12 }, (_, i) => i);
  const hex = (r: number, rot: number) =>
    Array.from({ length: 6 }, (_, i) => {
      const a = rot + (i * Math.PI) / 3;
      return `${100 + r * Math.cos(a)},${100 + r * Math.sin(a)}`;
    }).join(" ");
  const tri = (r: number, rot: number) =>
    Array.from({ length: 3 }, (_, i) => {
      const a = rot + (i * 2 * Math.PI) / 3;
      return `${100 + r * Math.cos(a)},${100 + r * Math.sin(a)}`;
    }).join(" ");
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" className={`rune-circle ${className}`}>
      <g className="rune-outer" fill="none" stroke="currentColor">
        <circle cx="100" cy="100" r="94" strokeWidth="6" opacity="0.08" />
        <circle cx="100" cy="100" r="94" strokeWidth="1.2" opacity="0.8" />
        <circle cx="100" cy="100" r="82" strokeWidth="0.8" opacity="0.6" />
        {ticks.map((i) => {
          const a = (i * Math.PI * 2) / 36;
          const r0 = i % 3 === 0 ? 82 : 86;
          return <line key={i} x1={100 + r0 * Math.cos(a)} y1={100 + r0 * Math.sin(a)} x2={100 + 94 * Math.cos(a)} y2={100 + 94 * Math.sin(a)} strokeWidth="0.9" opacity="0.75" />;
        })}
        {glyphs.map((i) => {
          const a = (i * Math.PI * 2) / 12 + 0.13;
          const x = 100 + 88 * Math.cos(a);
          const y = 100 + 88 * Math.sin(a);
          return (
            <g key={i} transform={`translate(${x} ${y}) rotate(${(a * 180) / Math.PI + 90})`} strokeWidth="0.9">
              {i % 3 === 0 ? <path d="M-2.5 -2 L0 2 L2.5 -2" /> : i % 3 === 1 ? <path d="M-2 0 H2 M0 -2.5 V2.5" /> : <circle r="1.6" />}
            </g>
          );
        })}
      </g>
      <g className="rune-inner" fill="none" stroke="currentColor">
        <polygon points={hex(64, 0)} strokeWidth="0.9" opacity="0.7" />
        <polygon points={tri(64, -Math.PI / 2)} strokeWidth="1" opacity="0.85" />
        <polygon points={tri(64, Math.PI / 2)} strokeWidth="1" opacity="0.85" />
        <circle cx="100" cy="100" r="32" strokeWidth="0.8" opacity="0.6" />
        <circle cx="100" cy="100" r="64" strokeWidth="5" opacity="0.06" />
      </g>
    </svg>
  );
};
