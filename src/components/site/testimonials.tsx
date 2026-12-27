import { Reveal } from "@/components/motion/reveal";
import { SplitHeading } from "@/components/motion/split-heading";
import type { Testimonial } from "@/lib/types";

/** Shows the reviews in src/data/content.json. Renders nothing until there is a genuine one. */
export function Testimonials({ items }: { items: Testimonial[] }) {
  if (!items.length) return null;
  return (
    <section id="reviews" className="bg-coal py-24 lg:py-36">
      <div className="shell"><SplitHeading text="From our customers" className="display-lg" /></div>
      <Reveal className="mt-12" amount={0.2}>
        <ul data-reveal tabIndex={0} aria-label="Customer reviews" className="flex snap-x snap-mandatory gap-10 overflow-x-auto scroll-px-[clamp(1.25rem,4vw,4.5rem)] px-[clamp(1.25rem,4vw,4.5rem)] pb-6 lg:gap-16">
          {items.map((t) => (
            <li key={t.quote} className="w-[min(34rem,84vw)] shrink-0 snap-start">
              <figure>
                <blockquote className="semiwide text-2xl leading-snug tracking-tight">“{t.quote}”</blockquote>
                <figcaption className="mt-6 text-fog"><span className="text-snow">{t.author}</span>{t.source && `, ${t.source}`}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
