"use client";

import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useReducedMotion } from "@/components/motion/use-reduced-motion";
import type { PointerEvent, ReactNode } from "react";

const spring = { stiffness: 220, damping: 22, mass: 0.6 };

/** Pulls its child a few pixels towards the cursor. */
export function Magnetic({ children, className = "inline-block", strength = 0.22 }: { children: ReactNode; className?: string; strength?: number }) {
  const reduce = useReducedMotion();
  const x = useSpring(useMotionValue(0), spring);
  const y = useSpring(useMotionValue(0), spring);
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left - r.width / 2) * strength);
    y.set((e.clientY - r.top - r.height / 2) * strength);
  };
  const leave = () => { x.set(0); y.set(0); };
  return <motion.div className={className} style={{ x, y }} onPointerMove={move} onPointerLeave={leave}>{children}</motion.div>;
}

/** Tilts up to `max` degrees towards the cursor, with a highlight that follows it. */
export function Tilt({ children, className = "", max = 3.5 }: { children: ReactNode; className?: string; max?: number }) {
  const reduce = useReducedMotion();
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const lit = useSpring(0, spring);
  const rotateY = useSpring(useTransform(px, [0, 1], [-max, max]), spring);
  const rotateX = useSpring(useTransform(py, [0, 1], [max, -max]), spring);
  const sheen = useTransform([px, py], ([x, y]: number[]) => `radial-gradient(420px circle at ${x * 100}% ${y * 100}%, rgb(255 255 255 / 0.2), transparent 70%)`);
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width);
    py.set((e.clientY - r.top) / r.height);
    lit.set(1);
  };
  const leave = () => { px.set(0.5); py.set(0.5); lit.set(0); };
  return (
    <motion.div className={`relative ${className}`} style={{ rotateX, rotateY, transformPerspective: 1100 }} onPointerMove={move} onPointerLeave={leave}>
      {children}
      <motion.div aria-hidden className="pointer-events-none absolute inset-0 mix-blend-soft-light" style={{ background: sheen, opacity: lit }} />
    </motion.div>
  );
}
