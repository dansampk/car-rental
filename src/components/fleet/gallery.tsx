"use client";

import { AnimatePresence, motion, type PanInfo } from "motion/react";
import { useReducedMotion } from "@/components/motion/use-reduced-motion";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { VehicleImage } from "@/lib/types";

const slide = {
  enter: (d: number) => ({ x: d === 0 ? 0 : `${d * 12}%`, opacity: 0 }),
  centre: { x: 0, opacity: 1 },
  exit: (d: number) => ({ x: `${d * -12}%`, opacity: 0 }),
};

export function Gallery({ images, name }: { images: VehicleImage[]; name: string }) {
  const [[index, direction], setPosition] = useState<[number, number]>([0, 0]);
  const [zoomed, setZoomed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const reduce = useReducedMotion();
  const many = images.length > 1;
  const current = images[index];

  const go = (d: number) => many && setPosition(([i]) => [(i + d + images.length) % images.length, d]);
  const jump = (to: number) => setPosition(([i]) => [to, Math.sign(to - i)]);
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") go(1);
    else if (e.key === "ArrowLeft") go(-1);
    else return;
    e.preventDefault();
  };
  const onDragEnd = (_: unknown, { offset, velocity }: PanInfo) => {
    const push = offset.x + velocity.x * 0.2;
    if (Math.abs(push) > 80) go(push < 0 ? 1 : -1);
  };

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (zoomed && !el.open) el.showModal();
    if (!zoomed && el.open) el.close();
    document.documentElement.style.overflow = zoomed ? "hidden" : "";
    return () => { document.documentElement.style.overflow = ""; };
  }, [zoomed]);

  if (!current) return null;

  const stage = (full: boolean) => (
    <AnimatePresence initial={false} custom={direction} mode="popLayout">
      <motion.div
        key={current.id}
        custom={direction}
        variants={reduce ? undefined : slide}
        initial="enter" animate="centre" exit="exit"
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        drag={many ? "x" : false}
        dragDirectionLock
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.35}
        onDragEnd={onDragEnd}
        className="absolute inset-0 touch-pan-y"
      >
        <Image src={current.url} alt={current.alt || name} fill draggable={false} quality={85} sizes="100vw" className={full ? "object-contain" : "object-cover"} />
      </motion.div>
    </AnimatePresence>
  );

  const arrows = many && (
    <>
      <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className="grid size-12 place-items-center rounded-edge bg-ink/75 transition-colors hover:bg-snow hover:text-ink"><ChevronLeft /></button>
      <button type="button" onClick={() => go(1)} aria-label="Next photo" className="grid size-12 place-items-center rounded-edge bg-ink/75 transition-colors hover:bg-snow hover:text-ink"><ChevronRight /></button>
    </>
  );

  return (
    <section className="relative z-10" aria-label={`Photos of ${name}`} aria-roledescription="carousel" onKeyDown={onKey}>
      <div className="relative h-[62svh] min-h-80 overflow-hidden bg-coal lg:h-[80svh]">
          {stage(false)}
          <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-ink/80 to-transparent to-35%" />
          <div className="shell absolute inset-x-0 bottom-5 flex items-center justify-end gap-2">
            {arrows}
            <button type="button" onClick={() => setZoomed(true)} aria-label="Open full screen photo" className="grid size-12 place-items-center rounded-edge bg-ink/75 transition-colors hover:bg-snow hover:text-ink"><Expand className="size-5" /></button>
          </div>
        </div>
      {many && (
        <div className="shell mt-3 flex gap-3 overflow-x-auto py-1">
          {images.map((img, i) => (
            <button key={img.id} type="button" onClick={() => jump(i)} aria-label={`Show photo ${i + 1} of ${images.length}`} aria-current={i === index} className={`relative aspect-video w-24 shrink-0 overflow-hidden rounded-edge border-2 transition-[border-color,opacity] sm:w-32 ${i === index ? "border-signal" : "border-transparent opacity-60 hover:opacity-100"}`}>
              <Image src={img.url} alt="" fill sizes="8rem" className="object-cover" />
            </button>
          ))}
        </div>
      )}
      <dialog ref={dialog} aria-label={`${name}, full screen photos`} onClose={() => setZoomed(false)} data-lenis-prevent className="m-0 h-dvh max-h-none w-dvw max-w-none bg-ink/96 text-snow backdrop:bg-ink">
        {zoomed && (
          <>
            <div className="absolute inset-0 overflow-hidden">{stage(true)}</div>
            <p aria-live="polite" className="absolute top-6 left-6 tabular-nums text-alloy">{index + 1} of {images.length}</p>
            <button type="button" autoFocus onClick={() => setZoomed(false)} aria-label="Close full screen" className="absolute top-4 right-4 grid size-12 place-items-center rounded-edge bg-ink/75 hover:bg-snow hover:text-ink"><X /></button>
            <div className="absolute inset-x-4 bottom-6 flex justify-center gap-3">{arrows}</div>
          </>
        )}
      </dialog>
    </section>
  );
}
