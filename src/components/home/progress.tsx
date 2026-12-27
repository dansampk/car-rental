"use client";

import { motion, useScroll, useSpring } from "motion/react";
import { useEffect, useState } from "react";

const MARKS = [
  ["arrival", "Arrival"],
  ["lamp", "The machine"],
  ["road", "The road"],
  ["fleet", "Showroom"],
  ["booking", "Booking"],
] as const;

/** Where the visitor is in the film, on the right-hand edge of large screens. */
export function SceneProgress() {
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 160, damping: 32 });
  useEffect(() => {
    const read = () => {
      let on = -1;
      MARKS.forEach(([id], i) => {
        const el = document.querySelector(`[data-beat="${id}"]`);
        if (el && el.getBoundingClientRect().top < innerHeight * 0.5) on = i;
      });
      const stage = document.querySelector("[data-stage]");
      if (stage && stage.getBoundingClientRect().bottom < innerHeight * 0.7) on = -1;
      setActive(on);
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
  }, []);
  return (
    <>
      <motion.span aria-hidden style={{ scaleX }} className="fixed inset-x-0 top-0 z-[55] h-0.5 origin-left bg-signal" />
      <ol aria-hidden className={`fixed top-1/2 right-4 z-30 hidden -translate-y-1/2 flex-col items-end gap-3 text-sm transition-opacity duration-500 2xl:flex ${active < 0 ? "opacity-0" : "opacity-100"}`}>
        {MARKS.map(([id, label], i) => (
          <li key={id} className="flex items-center gap-2.5">
            <span className={`transition-all duration-500 ease-drive ${i === active ? "opacity-100" : "translate-x-2 opacity-0"}`}>{label}</span>
            <span className={`h-px transition-all duration-500 ease-drive ${i === active ? "w-9 bg-signal" : "w-4 bg-snow/45"}`} />
          </li>
        ))}
      </ol>
    </>
  );
}
