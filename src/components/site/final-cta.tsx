"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { useReducedMotion } from "@/components/motion/use-reduced-motion";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { Magnetic } from "@/components/motion/pointer";
import closing from "@/media/closing.jpg";

/** The closing line is a window: Karachi shows through the letters, which then open out into the whole view. */
export function FinalCta() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const zoom = useTransform(p, [0, 0.72], [1, 26]);
  const mask = useTransform(p, [0.5, 0.72], [1, 0]);
  const photo = useTransform(p, [0, 1], [1.22, 1]);
  const after = useTransform(p, [0.66, 0.86], [0, 1]);
  const rise = useTransform(p, [0.66, 0.9], [60, 0]);
  return (
    <section ref={ref} className="relative z-10 bg-ink motion-safe:h-[260svh]">
      <div className="h-svh overflow-hidden motion-safe:sticky motion-safe:top-0">
        <motion.div className="absolute inset-0" style={reduce ? undefined : { scale: photo }}>
          <Image src={closing} alt="Do Darya on the Karachi coast at dusk, its lights reflected in the sea" fill placeholder="blur" sizes="100vw" className="object-cover brightness-125" />
        </motion.div>
        {!reduce && (
          <motion.div aria-hidden style={{ opacity: mask }} className="absolute inset-0 overflow-hidden mix-blend-multiply">
            <div className="absolute inset-0 grid place-items-center bg-black">
              <motion.p style={{ scale: zoom }} className="origin-[37.5%_24%] text-center text-[14.2vw] leading-[0.86] font-extrabold tracking-[-0.05em] text-white uppercase [font-stretch:125%]">Ready for<br />the road?</motion.p>
            </div>
          </motion.div>
        )}
        <motion.div style={reduce ? undefined : { opacity: after, y: rise }} className="absolute inset-0">
          <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/25 to-transparent" />
          <div className="shell relative flex h-full flex-col justify-end pb-24">
            <h2 className="display-xl">Ready for the road?</h2>
            <div className="mt-7 flex flex-wrap items-center justify-between gap-6">
              <p className="max-w-md text-lg text-alloy">Find your next ride and make every journey count.</p>
              <Magnetic><Link href="/fleet" className="btn btn-solid">Explore our fleet</Link></Magnetic>
            </div>
          </div>
          <Link href="/photo-credits" className="absolute right-[clamp(1.25rem,4vw,4.5rem)] bottom-5 text-sm text-alloy">Do Darya, Karachi. Photo by Hammad Khan</Link>
        </motion.div>
      </div>
    </section>
  );
}
