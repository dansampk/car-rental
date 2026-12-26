"use client";

import { motion, useMotionValue, useSpring, useTransform, useVelocity } from "motion/react";
import { useReducedMotion } from "@/components/motion/use-reduced-motion";
import Image, { type StaticImageData } from "next/image";
import { useState, type PointerEvent } from "react";
import { Reveal } from "@/components/motion/reveal";
import { CountUp } from "@/components/motion/scroll";
import { SplitHeading } from "@/components/motion/split-heading";
import cabin from "@/media/cabin.jpg";
import detail from "@/media/detail.jpg";
import hero from "@/media/hero.jpg";
import road from "@/media/editorial.jpg";

const REASONS: { title: string; body: string; image: StaticImageData }[] = [
  { title: "Diverse vehicle selection", body: "Economy hatchbacks, family SUVs, pickups and executive saloons in one fleet.", image: road },
  { title: "Simple booking process", body: "Choose a car and your dates, see an estimate straight away, then send one short request.", image: cabin },
  { title: "Professional customer support", body: "A person reads your request and replies to settle the details with you before anything is confirmed.", image: hero },
  { title: "Flexible rental options", body: "Rates are per day, so you can book a single day or a longer stretch, with your own pickup and drop-off points.", image: detail },
];

/** Large rows on brushed aluminium. Hovering a row brings up a photo that swings with the pointer. */
export function Reasons({ facts }: { facts: { value: number; label: string }[] }) {
  const [active, setActive] = useState<number | null>(null);
  const reduce = useReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const x = useSpring(px, { stiffness: 160, damping: 20, mass: 0.6 });
  const y = useSpring(py, { stiffness: 160, damping: 20, mass: 0.6 });
  const swing = useSpring(useTransform(useVelocity(x), [-1800, 1800], [-16, 16]), { stiffness: 120, damping: 14 });
  const skew = useTransform(swing, (v) => v * 0.55);
  const move = (e: PointerEvent<HTMLUListElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    px.set(e.clientX - r.left);
    py.set(e.clientY - r.top);
  };
  return (
    <section id="why-us" className="aluminium relative z-10 text-ink">
      <div className="shell pt-24 pb-20 lg:pt-36 lg:pb-28">
        <SplitHeading text={"Chosen for the\nway you travel"} className="display-lg max-w-5xl" />
        <ul className="relative mt-14 lg:mt-24" onPointerMove={move} onPointerLeave={() => setActive(null)}>
          {REASONS.map((r, i) => (
            <Reveal as="li" key={r.title} amount={0.4} onPointerEnter={(e: PointerEvent) => e.pointerType === "mouse" && setActive(i)} className="group border-t border-ink/30 last:border-b">
              <div className="grid gap-x-10 gap-y-3 py-7 transition-[padding] duration-700 ease-drive lg:grid-cols-[1.7fr_1fr] lg:items-center lg:py-9 lg:group-hover:pl-10">
                <h3 className={`text-[clamp(1.7rem,4.3vw,4.1rem)] leading-none tracking-[-0.035em] transition-[font-stretch,font-weight,opacity] duration-700 ease-drive ${active === i ? "font-[650] [font-stretch:122%]" : `font-medium [font-stretch:96%] ${active === null ? "" : "opacity-45"}`}`}>{r.title}</h3>
                <p data-reveal className="relative z-20 max-w-md text-lg text-ink/80">{r.body}</p>
              </div>
            </Reveal>
          ))}
          {!reduce && (
            <motion.div aria-hidden className="pointer-events-none absolute top-0 left-0 z-10 hidden lg:block" style={{ x, y, rotate: swing, skewX: skew }}>
              <div className="relative -mt-44 -ml-40 h-56 w-80">
                {REASONS.map((r, i) => (
                  <motion.div key={r.title} className="absolute inset-0 overflow-hidden" initial={false} animate={active === i ? { clipPath: "inset(0% 0% 0% 0%)", scale: 1 } : { clipPath: active !== null && i < active ? "inset(0% 0% 100% 0%)" : "inset(100% 0% 0% 0%)", scale: 0.94 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
                    <Image src={r.image} alt="" fill sizes="20rem" className="object-cover" />
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </ul>
        <dl className="mt-16 flex flex-wrap items-end justify-between gap-x-16 gap-y-10 lg:mt-24">
          {facts.map((f) => (
            <div key={f.label} className="flex flex-col-reverse">
              <dt className="mt-2 text-ink/75">{f.label}</dt>
              <dd className="wide text-[clamp(3.6rem,9vw,8.5rem)] leading-[0.85] font-semibold tracking-[-0.06em]"><CountUp value={f.value} /></dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
