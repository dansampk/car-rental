"use client";

import { useEffect, useRef } from "react";

const NAME = [..."SUFYAN"];

/** Letters widen as the cursor gets close, along the typeface's width axis. */
export function ProximityName() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    const letters = [...el.children] as HTMLElement[];
    let frame = 0;
    const paint = (x: number | null) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = el.getBoundingClientRect();
        for (const [i, letter] of letters.entries()) {
          const centre = box.left + ((i + 0.5) / letters.length) * box.width;
          const near = x === null ? 0.5 : Math.max(0, 1 - Math.abs(x - centre) / (box.width * 0.38));
          letter.style.fontStretch = `${62 + near * 63}%`;
          letter.style.fontWeight = String(Math.round(300 + near * 500));
        }
      });
    };
    const move = (e: PointerEvent) => paint(e.clientX);
    const leave = () => paint(null);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => { cancelAnimationFrame(frame); el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
  }, []);
  return (
    <div ref={ref} aria-hidden="true" className="flex h-[17vw] cursor-default select-none items-end justify-between overflow-hidden text-[21vw] leading-[0.72] text-graphite">
      {NAME.map((l, i) => <span key={i} className="inline-block transition-[font-stretch,font-weight] duration-300 ease-out" style={{ fontStretch: "94%", fontWeight: 550 }}>{l}</span>)}
    </div>
  );
}
