"use client";

import { AnimatePresence, motion } from "motion/react";

/** A price on a departures board: only the digits that change turn over. */
export function SplitFlap({ value, className = "" }: { value: string; className?: string }) {
  const cells = [...value];
  return (
    <span className={`inline-flex tabular-nums ${className}`}>
      <span className="sr-only">{value}</span>
      {cells.map((ch, i) => {
        const place = cells.length - i;
        return (
          <span key={place} aria-hidden className={`relative inline-block overflow-hidden text-center [perspective:300px] ${/\d/.test(ch) ? "w-[0.72em]" : "w-[0.3em]"}`}>
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span key={ch} className="block origin-center [backface-visibility:hidden]" initial={{ rotateX: 90, y: "45%", opacity: 0 }} animate={{ rotateX: 0, y: "0%", opacity: 1 }} exit={{ rotateX: -90, y: "-45%", opacity: 0 }} transition={{ duration: 0.42, delay: i * 0.045, ease: [0.3, 0.9, 0.3, 1] }}>{ch}</motion.span>
            </AnimatePresence>
          </span>
        );
      })}
    </span>
  );
}
