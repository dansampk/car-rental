"use client";

import { animate, useInView } from "motion/react";
import { useReducedMotion } from "@/components/motion/use-reduced-motion";
import { useEffect, useRef } from "react";

/** Counts up to `value` once visible. The server renders the final number. */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.8 });
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!seen || reduce || !el) return;
    const controls = animate(value * 0.4, value, { duration: 1.3, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => { el.textContent = Math.round(v).toLocaleString("en-US"); } });
    return () => { controls.stop(); el.textContent = value.toLocaleString("en-US"); };
  }, [seen, reduce, value]);
  return <span ref={ref} className={`tabular-nums ${className ?? ""}`}>{value.toLocaleString("en-US")}</span>;
}
