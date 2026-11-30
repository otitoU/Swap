"use client";

import { useEffect, useState } from "react";
import { Veins } from "./veins";

type Side = { line: string; who: string; role: string };

// Example trades. Names are illustrative, not real members.
const TRADES: [Side, Side][] = [
  [
    { line: "I build websites.", who: "Maya", role: "web developer, UA Little Rock" },
    { line: "I braid hair.", who: "Dre", role: "stylist on South Main" },
  ],
  [
    { line: "I bake bread.", who: "Tasha", role: "bakery owner in Hillcrest" },
    { line: "I keep books.", who: "Ben", role: "accounting student" },
  ],
  [
    { line: "I shoot photos.", who: "Priya", role: "photographer" },
    { line: "I cook for crowds.", who: "Luis", role: "food truck owner" },
  ],
];

const lineClass =
  "font-display text-[clamp(2.75rem,8vw,7.25rem)] leading-[0.95] tracking-[-0.02em] text-ink";

/**
 * The trade itself is the hero. Two people say what they do, in giant type,
 * and an amber vein runs through the marble between them.
 */
export function HeroTrade() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    // Auto-advance only when the visitor has not asked for less motion
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (paused || still) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % TRADES.length), 6000);
    return () => clearInterval(t);
  }, [paused]);

  const [a, b] = TRADES[index];

  return (
    <section
      className="relative isolate overflow-hidden border-y border-border bg-bg-card"
      aria-label="Example trades"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <Veins
        className="absolute inset-0 -z-10 h-full w-full"
        lines={22}
        pool={13}
        seed={7}
        eddies={[
          { x: 0.83, y: 0.3, r: 0.1 },
          { x: 0.16, y: 0.66, r: 0.08 },
          { x: 0.52, y: 0.95, r: 0.06 },
        ]}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div key={index} className="trade-in relative h-[min(74vh,660px)] min-h-[480px]" aria-live="polite">
          {/* The vein that joins the two people */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <path
              d="M3 44 C 20 52, 34 58, 50 50 S 80 34, 97 60"
              pathLength={1}
              className="vein-draw"
              fill="none"
              stroke="var(--spark)"
              strokeWidth="2"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          <figure className="absolute left-0 top-[11%] max-w-[86%]">
            <p className={lineClass}>{a.line}</p>
            <figcaption className="mt-3 text-sm text-ink-soft sm:text-base">
              <span className="text-ink">{a.who}</span>, {a.role}
            </figcaption>
          </figure>

          <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-spark/50 bg-bg-card px-3 py-1 text-xs font-medium text-spark sm:text-sm">
            Swapped
          </span>

          <figure className="absolute bottom-[11%] right-0 max-w-[86%] text-right">
            <p className={lineClass}>{b.line}</p>
            <figcaption className="mt-3 text-sm text-ink-soft sm:text-base">
              <span className="text-ink">{b.who}</span>, {b.role}
            </figcaption>
          </figure>
        </div>
      </div>

      <div className="absolute bottom-5 right-4 flex gap-1.5 sm:right-6" role="tablist" aria-label="Choose an example trade">
        {TRADES.map((_, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={`Show example trade ${i + 1}`}
            onClick={() => setIndex(i)}
            className={`h-1.5 rounded-full transition-all ${
              i === index ? "w-6 bg-spark" : "w-1.5 bg-ink/30 hover:bg-ink/60"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
