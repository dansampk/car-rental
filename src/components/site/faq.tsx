"use client";

import { AnimatePresence, motion } from "motion/react";
import { Plus } from "lucide-react";
import { useId, useState } from "react";
import { SplitHeading } from "@/components/motion/split-heading";
import type { Faq as Item } from "@/lib/types";

export function Faq({ items }: { items: Item[] }) {
  const [open, setOpen] = useState<string | null>(items[0]?.id ?? null);
  const id = useId();
  if (!items.length) return null;
  return (
    <section id="faq" className="border-t border-white/10">
      <div className="shell grid gap-12 py-24 lg:grid-cols-12 lg:py-36">
        <div className="lg:col-span-4"><SplitHeading text={"Good to\nknow"} className="display-lg lg:sticky lg:top-28" /></div>
        <div className="border-b border-white/15 lg:col-span-8">
          {items.map((f) => {
            const active = open === f.id;
            return (
              <div key={f.id} className="border-t border-white/15">
                <h3>
                  <button type="button" id={`${id}-q-${f.id}`} aria-expanded={active} aria-controls={`${id}-a-${f.id}`} onClick={() => setOpen(active ? null : f.id)} className="group flex w-full items-center justify-between gap-6 py-6 text-left">
                    <span className="semiwide text-lg font-semibold leading-snug tracking-tight sm:text-xl">{f.question}</span>
                    <Plus aria-hidden className={`size-6 shrink-0 transition-transform duration-500 ease-drive ${active ? "rotate-45 text-signal" : "text-fog group-hover:rotate-90"}`} />
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {active && (
                    <motion.div id={`${id}-a-${f.id}`} role="region" aria-labelledby={`${id}-q-${f.id}`} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
                      <p className="max-w-2xl pb-7 text-lg whitespace-pre-line text-fog">{f.answer}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
