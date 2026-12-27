"use client";

import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { useReducedMotion } from "@/components/motion/use-reduced-motion";
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState, type PointerEvent } from "react";
import { Stage } from "@/components/stage/stage";
import type { ShowroomItem } from "@/lib/showroom";
import type { Category } from "@/lib/types";
import poster from "@/media/stage-showroom.jpg";
import { Showroom } from "./showroom";

type Props = { items: ShowroomItem[]; categories: Category[] };
type Sort = "featured" | "low" | "high";

/** The whole list at a glance under the showroom, for people who already know what they want. */
function Index({ items, categories, selected }: Props & { selected: string }) {
  const [sort, setSort] = useState<Sort>("featured");
  const [hover, setHover] = useState<string | null>(null);
  const reduce = useReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const x = useSpring(px, { stiffness: 170, damping: 22 });
  const y = useSpring(py, { stiffness: 170, damping: 22 });
  const names = Object.fromEntries(categories.map((c) => [c.slug, c.name]));
  const matches = selected === "all" ? items : items.filter((i) => i.categories.includes(selected));
  const shown = sort === "featured" ? matches : [...matches].sort((a, b) => (sort === "low" ? 1 : -1) * (a.rate - b.rate));
  const move = (e: PointerEvent<HTMLUListElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    px.set(e.clientX - r.left);
    py.set(e.clientY - r.top);
  };
  const car = shown.find((i) => i.slug === hover);
  return (
    <section aria-labelledby="rates-title" className="aluminium relative z-10 py-20 text-ink lg:py-28">
      <div className="shell">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
          <h2 id="rates-title" className="display-lg">{selected === "all" ? "Every rate" : names[selected]}</h2>
          <label className="flex items-center gap-3">
            Sort by
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="min-h-11 border border-ink/50 bg-transparent px-3 [color-scheme:light]">
              <option value="featured">Our selection</option>
              <option value="low">Rate, low to high</option>
              <option value="high">Rate, high to low</option>
            </select>
          </label>
        </div>
        <p className="sr-only" aria-live="polite">{shown.length} {shown.length === 1 ? "vehicle" : "vehicles"} shown</p>
        <ul className="relative border-b border-ink/30" onPointerMove={move} onPointerLeave={() => setHover(null)}>
          <AnimatePresence initial={false} mode="popLayout">
            {shown.map((i) => (
              <motion.li key={i.slug} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }} onPointerEnter={(e) => setHover(e.pointerType === "mouse" ? i.slug : null)}>
                <article className="group border-t border-ink/30">
                  <Link href={`/fleet/${i.slug}`} data-cursor="View" className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-x-4 py-3 transition-[padding] duration-500 ease-drive hover:pl-3 sm:grid-cols-[7rem_1.6fr_1fr_auto_2rem] sm:gap-x-8 lg:py-4">
                    <span className="relative block h-12 lg:h-14">{i.image && <Image src={i.image} alt="" fill sizes="7rem" className={i.cutout ? "object-contain" : "object-cover"} />}</span>
                    <h3 className="semiwide text-lg font-semibold tracking-tight lg:text-2xl">{i.name}</h3>
                    <span className="hidden text-ink/75 sm:block">{i.categories.map((c) => names[c]).filter(Boolean).join(", ")}{i.status !== "available" && (i.status === "on_rent" ? ", on rent now" : ", in maintenance")}</span>
                    <span className="text-right tabular-nums"><span className="text-sm text-ink/75">PKR </span><strong className="semiwide text-lg font-semibold lg:text-2xl">{i.rate.toLocaleString("en-US")}</strong></span>
                    <ArrowUpRight aria-hidden className="hidden transition-transform duration-500 ease-drive group-hover:translate-x-1 group-hover:-translate-y-1 sm:block" />
                  </Link>
                </article>
              </motion.li>
            ))}
          </AnimatePresence>
          {!reduce && (
            <motion.li role="presentation" className="pointer-events-none absolute top-0 left-0 z-10 hidden lg:block" style={{ x, y }}>
              <AnimatePresence mode="popLayout">
                {car?.cutout && (
                  <motion.div key={car.slug} className="absolute -top-52 left-16 h-56 w-96" initial={{ opacity: 0, x: 60, scale: 0.9 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: -50, scale: 0.94 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}>
                    <Image src={car.image} alt="" fill sizes="24rem" className="object-contain drop-shadow-[0_18px_14px_rgb(0_0_0/0.45)]" />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.li>
          )}
        </ul>
      </div>
    </section>
  );
}

function Fleet({ items, categories, selected, onSelect }: Props & { selected: string; onSelect: (slug: string) => void }) {
  return (
    <>
      <Stage items={items} poster={poster}>
        <Showroom items={items} categories={categories} selected={selected} onSelect={onSelect} heading="h1" />
      </Stage>
      <Index items={items} categories={categories} selected={selected} />
    </>
  );
}

/** The category lives in the URL so it can be linked and shared. */
export function FleetBrowser({ items, categories }: Props) {
  const params = useSearchParams();
  const pathname = usePathname();
  const wanted = params.get("category");
  const selected = categories.some((c) => c.slug === wanted) ? wanted! : "all";
  return <Fleet items={items} categories={categories} selected={selected} onSelect={(slug) => window.history.replaceState(null, "", slug === "all" ? pathname : `${pathname}?category=${slug}`)} />;
}

/** What the server sends while the URL is still unknown: the full, unfiltered fleet. */
export function FleetFallback({ items, categories }: Props) {
  return <Index items={items} categories={categories} selected="all" />;
}
