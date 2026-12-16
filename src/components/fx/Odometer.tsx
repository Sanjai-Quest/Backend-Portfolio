import React from "react";

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

/**
 * Odometer: every digit is a 0–9 strip that rolls to its value. Inspired by
 * ReactBits' Counter. Pure CSS transitions; screen readers get the plain value.
 */
export const Odometer: React.FC<{ value: string; className?: string }> = ({ value, className = "" }) => (
  <span className={`tabular inline-flex ${className}`} aria-label={value} role="text">
    {[...value].map((ch, i) =>
      /\d/.test(ch) ? (
        <span key={`${value.length - i}`} className="odo-digit" aria-hidden="true">
          <span className="odo-strip" style={{ transform: `translateY(-${Number(ch) * 10}%)` }}>
            {DIGITS.map((d) => (
              <span key={d} className="block h-[1em]">
                {d}
              </span>
            ))}
          </span>
        </span>
      ) : (
        <span key={`${value.length - i}-${ch}`} className="odo-sep" aria-hidden="true">
          {ch}
        </span>
      ),
    )}
  </span>
);
