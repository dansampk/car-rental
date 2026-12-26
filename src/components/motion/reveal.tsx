"use client";

import { useEffect, useRef, type ComponentPropsWithoutRef, type ElementType } from "react";

type Props<T extends ElementType> = { as?: T; amount?: number } & Omit<ComponentPropsWithoutRef<T>, "as">;

/**
 * Marks itself `data-in` the first time it scrolls into view. The movement is
 * CSS (see "entrances" in globals.css), driven by `data-reveal` on this element
 * or its descendants, so one observer can stagger a whole section.
 */
export function Reveal<T extends ElementType = "div">({ as, amount = 0.2, ...rest }: Props<T>) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || el.hasAttribute("data-in")) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.setAttribute("data-in", "");
        observer.disconnect();
      },
      // Tall sections may never show `amount` of themselves at once.
      { threshold: Math.min(amount, (window.innerHeight * 0.5) / Math.max(1, el.offsetHeight)), rootMargin: "0px 0px -6% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [amount]);
  const Tag = (as ?? "div") as ElementType;
  return <Tag ref={ref} {...rest} />;
}
