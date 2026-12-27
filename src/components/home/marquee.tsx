"use client";

import { motion, useAnimationFrame, useMotionValue, useScroll, useSpring, useTransform, useVelocity } from "motion/react";
import { useReducedMotion } from "@/components/motion/use-reduced-motion";
import Link from "next/link";
import { useRef } from "react";
import type { ShowroomItem } from "@/lib/showroom";

/** Car names roll past, faster while the page moves, and lean into the direction of travel. */
export function NameMarquee({ items }: { items: ShowroomItem[] }) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const speed = useSpring(useVelocity(scrollY), { stiffness: 200, damping: 50 });
  const skew = useTransform(speed, [-2400, 2400], [9, -9], { clamp: true });
  const offset = useMotionValue(0);
  const x = useTransform(offset, (v) => `${v}%`);
  const direction = useRef(-1);
  const paused = useRef(false);
  useAnimationFrame((_, dt) => {
    if (reduce || paused.current) return;
    const v = speed.get();
    if (Math.abs(v) > 60) direction.current = v > 0 ? -1 : 1;
    const next = offset.get() + direction.current * (dt / 1000) * (1.1 + Math.min(9, Math.abs(v) / 260));
    offset.set(next <= -50 ? next + 50 : next > 0 ? next - 50 : next);
  });
  if (!items.length) return null;
  return (
    <section aria-label="Every car in the fleet" className="relative z-10 overflow-hidden bg-signal py-6 text-ink lg:py-8" onPointerEnter={() => { paused.current = true; }} onPointerLeave={() => { paused.current = false; }}>
      <motion.div style={{ x, skewX: skew }} className={`flex w-max ${reduce ? "w-auto! overflow-x-auto" : ""}`}>
        {[0, 1].map((copy) => (
          <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0 items-baseline">
            {items.map((i) => (
              <li key={i.slug} className="px-6 lg:px-9">
                <Link href={`/fleet/${i.slug}`} tabIndex={copy ? -1 : undefined} className="wide text-3xl font-semibold tracking-[-0.03em] whitespace-nowrap hover:underline hover:decoration-2 hover:underline-offset-8 lg:text-5xl">{i.name}</Link>
              </li>
            ))}
          </ul>
        ))}
      </motion.div>
    </section>
  );
}
