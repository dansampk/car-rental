"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import { useEffect, useRef } from "react";

const STEPS = [
  { title: "Choose your vehicle", body: "Browse the fleet by category or by rate, and open any car to see its photos and daily price.", href: "/fleet", cta: "Browse the fleet" },
  { title: "Submit your booking", body: "Pick your dates and locations. You'll see the estimated amount before you send anything.", href: "/book", cta: "Start a booking" },
  { title: "Confirm and enjoy your journey", body: "We reply to confirm the vehicle and the final amount. After that, the road is yours.", href: null, cta: null },
];
/** One road through all three stops, in a 3000 by 600 box. */
const PATH = "M -40 430 C 260 430 330 190 640 190 S 1020 470 1360 440 S 1760 130 2080 170 S 2560 460 3060 300";

/** The three steps as a drive: scrolling moves sideways along a road that draws itself. */
export function Route() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia(root.current!);
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const track = root.current!.querySelector<HTMLElement>("[data-track]")!;
      const line = root.current!.querySelector<SVGPathElement>("[data-line-path]")!;
      const marker = root.current!.querySelector<SVGGElement>("[data-marker]")!;
      const length = line.getTotalLength();
      gsap.set(line, { strokeDasharray: length, strokeDashoffset: length });
      const at = { p: 0.02 };
      const place = () => {
        const a = line.getPointAtLength(length * at.p);
        const b = line.getPointAtLength(Math.min(length, length * at.p + 4));
        line.style.strokeDashoffset = String(length * (1 - at.p));
        // The drawing stretches with the screen; the car must not, so its scale and heading are worked out in pixels.
        const box = line.ownerSVGElement!.getBoundingClientRect();
        if (!box.width || !box.height) return;
        const sx = box.width / 3000;
        const sy = box.height / 600;
        const angle = (Math.atan2((b.y - a.y) * sy, (b.x - a.x) * sx) * 180) / Math.PI;
        marker.setAttribute("transform", `translate(${a.x} ${a.y}) scale(${1 / sx} ${1 / sy}) rotate(${angle})`);
      };
      place();
      const drive = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true } })
        .to(track, { x: () => -(track.scrollWidth - innerWidth) }, 0)
        .to(at, { p: 1, onUpdate: place }, 0);
      gsap.utils.toArray<HTMLElement>("[data-stop]").forEach((stop) => {
        gsap.from(stop.children, { yPercent: 60, opacity: 0, rotateX: -60, transformPerspective: 900, duration: 0.8, stagger: 0.08, ease: "power3.out", scrollTrigger: { trigger: stop, containerAnimation: drive, start: "left 82%", toggleActions: "play none none reverse" } });
      });
    });
    return () => mm.revert();
  }, []);
  return (
    <section ref={root} id="how-it-works" aria-labelledby="route-title" className="relative z-10 bg-[#15110e] motion-safe:h-[340svh]">
      <div className="overflow-hidden motion-safe:sticky motion-safe:top-0 motion-safe:h-svh">
        <div data-track className="relative motion-safe:h-full motion-safe:w-[330vw] motion-safe:lg:w-[240vw]">
          <svg aria-hidden viewBox="0 0 3000 600" preserveAspectRatio="none" className="absolute inset-x-0 top-[24%] h-[56%] w-full motion-reduce:hidden">
            <path d={PATH} fill="none" stroke="#2c241e" strokeWidth="92" vectorEffect="non-scaling-stroke" />
            <path d={PATH} fill="none" stroke="#5a4a3d" strokeWidth="2" strokeDasharray="26 22" vectorEffect="non-scaling-stroke" />
            <path data-line-path d={PATH} fill="none" stroke="#ffa03a" strokeWidth="3" />
            <g data-marker>
              <path d="M 6 -4 L 260 -46 L 260 46 L 6 4 Z" fill="url(#route-beam)" />
              <rect x="-34" y="-13" width="44" height="26" rx="7" fill="#f3f4f5" /><rect x="-20" y="-10" width="15" height="20" rx="3" fill="#15110e" />
            </g>
            <defs><linearGradient id="route-beam"><stop stopColor="#ffd9a8" stopOpacity=".7" /><stop offset="1" stopColor="#ffd9a8" stopOpacity="0" /></linearGradient></defs>
          </svg>
          <h2 id="route-title" className="display-lg relative px-[clamp(1.25rem,4vw,4.5rem)] pt-24 motion-safe:absolute motion-safe:top-[11svh] motion-safe:pt-0">Three steps to<br />the driver&apos;s seat</h2>
          <ol className="motion-reduce:grid motion-reduce:gap-12 motion-reduce:px-[clamp(1.25rem,4vw,4.5rem)] motion-reduce:py-16 motion-reduce:lg:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} data-stop className={["route-stop-1", "route-stop-2", "route-stop-3"][i]}>
                <span aria-hidden className="figure block text-[#ffb469]!">{i + 1}</span>
                <h3 className="display-md mt-3">{s.title}</h3>
                <p className="mt-3 text-lg text-[#d9cdc3]">{s.body}</p>
                {s.href && <div className="mt-3"><Link href={s.href} className="underline-grow inline-block font-semibold">{s.cta}</Link></div>}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
