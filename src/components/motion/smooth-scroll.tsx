"use client";

import type Lenis from "lenis";
import { useEffect } from "react";

let lenis: Lenis | undefined;

/** Scrolls to a page position with the same easing as the wheel. */
export function scrollToY(y: number, instant = false) {
  if (lenis && !instant) lenis.scrollTo(y, { duration: 1.1 });
  else window.scrollTo({ top: y, behavior: instant || matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
}

/** Eases wheel scrolling with a mouse. Touch and reduced-motion keep native scrolling. */
export function SmoothScroll() {
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let cancelled = false;
    import("lenis").then(({ default: Lenis }) => {
      if (!cancelled) lenis = new Lenis({ autoRaf: true, lerp: 0.12, anchors: true });
    });
    return () => { cancelled = true; lenis?.destroy(); lenis = undefined; };
  }, []);
  return null;
}
