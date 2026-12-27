"use client";

import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Magnetic } from "@/components/motion/pointer";
import { scrollToY } from "@/components/motion/smooth-scroll";
import { SplitFlap } from "@/components/motion/split-flap";
import { stage } from "@/components/stage/state";
import type { ShowroomItem } from "@/lib/showroom";
import type { Category } from "@/lib/types";

type Props = { items: ShowroomItem[]; categories: Category[]; selected: string; onSelect: (slug: string) => void; heading: "h1" | "h2" };

/** Cars rest at the front for a while, then swap quickly. */
const dwell = (x: number) => {
  const i = Math.floor(x);
  const t = Math.min(1, Math.max(0, (x - i - 0.18) / 0.64));
  return i + t * t * t * (t * (t * 6 - 15) + 10);
};

/**
 * The 3D line-up and its controls. Scroll position is the single source of truth:
 * dragging, arrows, keys and thumbnails all move the page to the matching car.
 */
export function Showroom({ items, categories, selected, onSelect, heading: Heading }: Props) {
  const section = useRef<HTMLElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(0);
  const cars = useMemo(() => (selected === "all" ? items : items.filter((i) => i.categories.includes(selected))), [items, selected]);
  const n = cars.length;
  const car = cars[Math.min(index, n - 1)];
  const used = categories.filter((c) => items.some((i) => i.categories.includes(c.slug)));

  const range = () => {
    const el = section.current!;
    const top = el.getBoundingClientRect().top + window.scrollY;
    return { top, length: el.offsetHeight - window.innerHeight };
  };
  const go = (to: number, instant = false) => {
    const { top, length } = range();
    const next = Math.max(0, Math.min(n - 1, to));
    scrollToY(Math.round(top + (n > 1 ? (next / (n - 1)) * length : 0)), instant);
  };

  useEffect(() => {
    const slugs = cars.map((c) => c.slug);
    let frame = 0;
    const read = () => {
      frame = 0;
      const el = section.current;
      if (!el) return;
      const box = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // The controls leave before they would slide across the car, and arrive once the set is lit.
      if (controls.current) {
        const shown = Math.max(0, Math.min(1, (box.bottom / vh - 0.8) / 0.18, (0.4 - box.top / vh) / 0.3));
        controls.current.style.opacity = String(shown);
        controls.current.style.visibility = shown ? "" : "hidden";
      }
      if (box.top > vh * 1.2 || box.bottom < vh * 0.55) return;
      const progress = Math.max(0, Math.min(1, -box.top / Math.max(1, box.height - vh)));
      const x = progress * (slugs.length - 1);
      stage.lineup = slugs;
      stage.shift = 0;
      stage.lane = dwell(x);
      setIndex(Math.round(x));
    };
    const onScroll = () => { frame ||= requestAnimationFrame(read); };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, [cars]);

  // Keep the active thumbnail in view without touching the page scroll.
  useEffect(() => {
    const ul = strip.current;
    const li = ul?.children[index] as HTMLElement | undefined;
    if (ul && li) ul.scrollTo({ left: li.offsetLeft - ul.clientWidth / 2 + li.clientWidth / 2, behavior: "smooth" });
  }, [index, cars]);

  const drag = useRef<{ x: number; y: number; scroll: number; moved: boolean } | null>(null);
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY, scroll: window.scrollY, moved: false };
    if (e.pointerType === "mouse") e.currentTarget.setPointerCapture(e.pointerId);
  };
  const moveDrag = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || e.pointerType !== "mouse" || n < 2) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 4) d.moved = true;
    if (!d.moved) return;
    const { top, length } = range();
    const step = length / (n - 1);
    scrollToY(Math.max(top, Math.min(top + length, d.scroll - (dx / (window.innerWidth * 0.42)) * step)), true);
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (e.pointerType !== "mouse") {
      // Touch: a sideways swipe moves one car, vertical swipes keep scrolling the page.
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - d.y) * 1.4) go(index - Math.sign(dx));
    } else if (d.moved) go(index);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    go(index + (e.key === "ArrowRight" ? 1 : -1));
  };

  const pick = (slug: string) => { onSelect(slug); go(0, true); };

  return (
    <section ref={section} id="fleet" aria-label="Fleet showroom" className="relative h-[430svh] group-data-[stage=still]/stage:bg-coal" onKeyDown={onKey}>
      <div ref={controls} className="sticky top-0 flex h-svh flex-col justify-between overflow-hidden pt-20 pb-4 lg:pt-28 lg:pb-7">
        <div className="absolute inset-0 touch-pan-y" data-cursor="Drag" onPointerDown={down} onPointerMove={moveDrag} onPointerUp={up} onPointerCancel={() => { drag.current = null; }} />

        <div className="shell pointer-events-none relative flex flex-wrap items-start justify-between gap-x-10 gap-y-3">
          <Heading className="semiwide text-lg font-semibold tracking-tight lg:text-xl">The showroom</Heading>
          <div role="group" aria-label="Filter by category" className="pointer-events-auto -mx-3 flex max-w-[calc(100%+1.5rem)] overflow-x-auto [scrollbar-width:none]">
            {[{ slug: "all", name: "All vehicles" }, ...used].map((c) => (
              <button key={c.slug} type="button" aria-pressed={selected === c.slug} onClick={() => pick(c.slug)} className={`relative min-h-11 shrink-0 px-3 text-[0.95rem] transition-colors ${selected === c.slug ? "text-snow" : "text-snow/65 hover:text-snow"}`}>
                {c.name}
                {selected === c.slug && <motion.span layoutId="showroom-tab" className="absolute inset-x-3 bottom-1 h-px bg-signal" />}
              </button>
            ))}
          </div>
        </div>

        {/* Shown when the 3D scene can't run. */}
        {car?.image && (
          <div className="pointer-events-none relative mx-auto my-4 hidden min-h-0 w-full max-w-4xl flex-1 group-data-[stage=still]/stage:block">
            <Image key={car.slug} src={car.image} alt="" fill sizes="(min-width: 64rem) 56rem, 100vw" className="object-contain" />
          </div>
        )}

        {car && (
          <div className="shell pointer-events-none relative">
            <div className="grid items-end gap-x-8 gap-y-4 lg:grid-cols-[1fr_auto_minmax(17rem,22rem)]">
              <div className="min-w-0" aria-live="polite">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={car.slug} initial={{ opacity: 0, y: 26, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -14, filter: "blur(6px)" }} transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}>
                    <p className="text-snow/75">{car.model ? car.make : "Luxury"}</p>
                    <h3 className="display-md mt-0.5">{car.model || car.make}</h3>
                  </motion.div>
                </AnimatePresence>
              </div>
              <p className="flex items-baseline gap-3 lg:justify-self-center lg:text-center">
                <span className="text-snow/75">PKR</span>
                <SplitFlap value={car.rate.toLocaleString("en-US")} className="wide text-5xl font-semibold leading-none tracking-[-0.04em] lg:text-7xl" />
                <span className="text-snow/75">per day</span>
              </p>
              <div className="glass pointer-events-auto p-4 lg:p-5">
                <p className="line-clamp-2 text-[0.95rem] text-alloy lg:line-clamp-3">{car.description}</p>
                <p className="mt-2 hidden text-sm text-snow/70 lg:block">{[...categories.filter((c) => car.categories.includes(c.slug)).map((c) => c.name), ...car.specs, car.status === "available" ? "Available" : car.status === "on_rent" ? "On rent now" : "In maintenance"].join(", ")}</p>
                <div className="mt-3 flex gap-2 lg:mt-4">
                  <Magnetic className="flex-1"><Link href={`/fleet/${car.slug}`} aria-label={`View details for ${car.name}`} className="btn btn-line w-full px-3">View details</Link></Magnetic>
                  {car.status !== "maintenance" && <Magnetic className="flex-1"><Link href={`/book?vehicle=${car.slug}`} aria-label={`Book now, ${car.name}`} className="btn btn-solid w-full px-3">Book now <ArrowUpRight /></Link></Magnetic>}
                </div>
              </div>
            </div>

            <div className="pointer-events-auto mt-4 flex items-center gap-3 border-t border-white/20 pt-3 lg:mt-6">
              <button type="button" data-snap onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous vehicle" className="grid size-11 shrink-0 place-items-center transition-opacity disabled:opacity-30"><ArrowLeft className="size-5" /></button>
              <button type="button" data-snap onClick={() => go(index + 1)} disabled={index >= n - 1} aria-label="Next vehicle" className="grid size-11 shrink-0 place-items-center transition-opacity disabled:opacity-30"><ArrowRight className="size-5" /></button>
              <span className="w-16 shrink-0 tabular-nums text-snow/75">{index + 1} of {n}</span>
              <ul ref={strip} className="flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none]">
                {cars.map((c, i) => (
                  <li key={c.slug} className="shrink-0">
                    <button type="button" onClick={() => go(i)} aria-label={`Show ${c.name}`} aria-current={i === index} className={`relative block h-11 w-20 transition-opacity duration-500 ease-drive lg:h-12 lg:w-24 ${i === index ? "opacity-100" : "opacity-55 hover:opacity-100"}`}>
                      {c.image && <Image src={c.image} alt="" fill sizes="6rem" className={`transition-transform duration-500 ease-drive ${i === index ? "" : "scale-[0.86]"} ${c.cutout ? "object-contain p-1" : "object-cover"}`} />}
                      {i === index && <motion.span layoutId="showroom-thumb" className="absolute inset-x-2 -bottom-px h-0.5 bg-signal" />}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
