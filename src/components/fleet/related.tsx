import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { ShowroomItem } from "@/lib/showroom";

/** Neighbouring cars as full-height panels, each in its own light. The one in focus widens. */
export function RelatedCars({ items }: { items: ShowroomItem[] }) {
  if (!items.length) return null;
  return (
    <section aria-labelledby="related-title" className="relative z-10 bg-ink pt-20 lg:pt-28">
      <h2 id="related-title" className="display-lg shell mb-10 lg:mb-14">You might also like</h2>
      <ul className="flex flex-col lg:h-[68svh] lg:min-h-[28rem] lg:flex-row">
        {items.map((i) => (
          <li key={i.slug} className="group relative h-80 min-w-0 overflow-hidden transition-[flex-grow] duration-700 ease-drive lg:h-auto lg:flex-1 lg:hover:grow-[1.7] lg:focus-within:grow-[1.7]" style={{ background: `radial-gradient(90% 70% at 50% 45%, ${i.tone[0]}, ${i.tone[1]})` }}>
            <Link href={`/fleet/${i.slug}`} data-cursor="View" className="flex h-full flex-col justify-between p-6 lg:p-9">
              <span className="flex items-start justify-between gap-4">
                <span className="semiwide text-2xl leading-tight font-semibold tracking-tight lg:text-3xl">{i.name}</span>
                <ArrowUpRight aria-hidden className="shrink-0 transition-transform duration-500 ease-drive group-hover:translate-x-1 group-hover:-translate-y-1" />
              </span>
              {i.image && (
                <span className="absolute inset-x-6 top-[24%] bottom-[20%] transition-transform duration-700 ease-drive group-hover:scale-105">
                  <Image src={i.image} alt="" fill sizes="(min-width: 64rem) 45vw, 100vw" className={i.cutout ? "object-contain drop-shadow-[0_24px_16px_rgb(0_0_0/0.5)]" : "object-cover"} />
                </span>
              )}
              <span className="relative tabular-nums"><span className="text-snow/80">PKR </span><strong className="wide text-2xl font-semibold">{i.rate.toLocaleString("en-US")}</strong><span className="text-snow/80"> per day</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
