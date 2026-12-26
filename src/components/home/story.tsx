import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Magnetic, Tilt } from "@/components/motion/pointer";
import { StageLoader } from "./stage-loader";
import { MAX_RENTAL_DAYS } from "@/lib/booking";
import type { ShowroomItem } from "@/lib/showroom";
import type { Category } from "@/lib/types";

const LINE = "Our commitment.";

export function Arrival({ items, categories }: { items: ShowroomItem[]; categories: Category[] }) {
  const rows = categories
    .map((c) => ({ ...c, from: Math.min(...items.filter((i) => i.categories.includes(c.slug)).map((i) => i.rate)) }))
    .filter((c) => Number.isFinite(c.from))
    .sort((a, b) => b.from - a.from);
  return (
    <section data-beat="arrival" className="relative h-[190svh]">
      <div className="sticky top-0 h-svh overflow-hidden">
        <div data-hero className="shell relative flex h-full flex-col justify-end pb-16 lg:pb-12">
          <h1 aria-label="Your journey. Our commitment.">
            {/* Line one stands inside the 3D scene once it is running; until then, and without WebGL, it is set here. */}
            <span aria-hidden="true" className="hero-line-one display-hero absolute top-[17svh] left-[clamp(1.25rem,4vw,4.5rem)] whitespace-nowrap">Your journey.</span>
            <span aria-hidden="true" className="display-hero block overflow-clip whitespace-nowrap py-[0.06em]">
              {[...LINE].map((c, i) => <span key={i} className="hero-char inline-block whitespace-pre" style={{ "--i": i } as React.CSSProperties}>{c}</span>)}
            </span>
          </h1>
          <div className="mt-5 grid items-end gap-x-10 gap-y-6 lg:mt-6 lg:grid-cols-[minmax(0,27rem)_auto_1fr]">
            <p className="hero-fade text-lg text-alloy">Discover the freedom of driving. From everyday comfort to extraordinary experiences, find the right vehicle for every journey in Karachi.</p>
            <div className="hero-fade flex flex-wrap gap-3" style={{ "--d": "1050ms" } as React.CSSProperties}>
              <Magnetic><Link href="#fleet" className="btn btn-solid">Explore our fleet</Link></Magnetic>
              <Magnetic><Link href="/book" className="btn btn-line">Book your ride</Link></Magnetic>
            </div>
            {rows.length > 0 && (
              <div className="hero-fade hidden w-full max-w-md justify-self-end xl:block" style={{ "--d": "1300ms" } as React.CSSProperties}>
                <Tilt max={7}>
                  <nav aria-label="Daily rates by category" className="glass px-4 py-3">
                    <ul className="grid grid-cols-2 gap-x-6">
                      <li className="flex min-h-9 items-center text-sm text-snow/75">PKR per day, from</li>
                      {rows.map((c) => (
                        <li key={c.slug}>
                          <Link href={`/fleet?category=${c.slug}`} className="flex min-h-9 items-center justify-between gap-3 border-b border-white/15 text-[0.95rem] transition-colors duration-300 hover:border-signal">
                            <span className="whitespace-nowrap">{c.name}</span><span className="font-semibold tabular-nums">{c.from.toLocaleString("en-US")}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </nav>
                </Tilt>
              </div>
            )}
          </div>
        </div>
        <StageLoader />
      </div>
    </section>
  );
}

function Beat({ name, figure, title, body, side, children }: { name: string; figure: string; title: string; body: string; side: "left" | "right"; children?: React.ReactNode }) {
  const left = side === "left";
  return (
    <section data-beat={name} data-scene className="relative h-[150svh] group-data-[stage=still]/stage:bg-ink/75">
      <div className="sticky top-0 h-svh overflow-hidden">
        {/* The camera looks straight at the detail, so the marker sits at the centre of the view. */}
        <span aria-hidden className={`absolute top-1/2 hidden h-px w-[17vw] bg-linear-to-r group-data-[stage=still]/stage:hidden! lg:block ${left ? "right-1/2 origin-right from-snow/80 to-snow" : "left-1/2 origin-left from-snow to-snow/80"}`} data-draw />
        <span aria-hidden className="reticle absolute top-1/2 left-1/2 hidden group-data-[stage=still]/stage:hidden! lg:block" />
        <div className={`shell flex h-full items-end pb-[11svh] lg:items-center lg:pb-0 ${left ? "" : "lg:justify-end"}`}>
          <div className="w-full max-w-md lg:w-[29vw] lg:max-w-none">
            <p data-line className="figure">{figure}</p>
            <h2 data-line className="display-md mt-3">{title}</h2>
            <p data-line className="mt-3 max-w-sm text-lg text-alloy">{body}</p>
            {children && <div data-line className="mt-5">{children}</div>}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Machine({ items }: { items: ShowroomItem[] }) {
  const lowest = Math.min(...items.map((i) => i.rate));
  return (
    <>
      <Beat name="lamp" side="left" figure={lowest.toLocaleString("en-US")} title="Rupees a day, and up" body="Every car carries its daily rate in plain sight. Pick your dates and the estimate works itself out." />
      <Beat name="wheel" side="right" figure={String(items.length)} title="Cars, one short list" body="Hatchbacks, sedans, SUVs, pickups and executive saloons. Choose by occasion, or by budget." />
      <Beat name="tail" side="left" figure={`1–${MAX_RENTAL_DAYS}`} title="Days, entirely yours" body="Take a car for a day or a season. You name the pickup and the drop-off.">
        <Link href="#booking" className="underline-grow inline-flex items-center gap-2 font-semibold">Start a booking <ArrowRight aria-hidden className="size-4" /></Link>
      </Beat>
    </>
  );
}

export function Road() {
  return (
    <section data-beat="road" data-scene aria-labelledby="road-title" className="relative h-[290svh] group-data-[stage=still]/stage:bg-ink/75">
      <div className="sticky top-0 flex h-svh flex-col justify-end overflow-hidden pb-[9svh]">
        <h2 id="road-title" aria-label="More than a ride. It's your way forward.">
          <span aria-hidden="true" className="display-hero road-line-one shell block whitespace-nowrap">More than a ride.</span>
          <span aria-hidden="true" data-way className="display-lg shell block"><span data-line className="block">It&apos;s your way forward.</span></span>
        </h2>
        <p data-line className="shell"><span className="mt-5 block max-w-md text-lg text-snow/85">A school run in an Alto. A wedding arrival in a BMW i7. A family weekend in a Prado.</span></p>
      </div>
    </section>
  );
}
