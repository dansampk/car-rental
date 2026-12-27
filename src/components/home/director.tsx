"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, type ReactNode } from "react";
import { ARRIVAL, SHOWROOM, stage, type Pose } from "@/components/stage/state";

const FULL_TURN = Math.PI * 2;

/**
 * Cuts the homepage together. Every [data-beat] section contributes camera poses at
 * scroll positions, and GSAP plays the sequence between them as the page moves.
 */
export function Director({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const el = root.current!;
    const cut = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let film: gsap.core.Timeline | undefined;
    let height = 0;
    let width = 0;

    const build = () => {
      if (el.offsetHeight === height && innerWidth === width) return;
      height = el.offsetHeight;
      width = innerWidth;
      const vh = innerHeight;
      const origin = el.getBoundingClientRect().top;
      const beat = (name: string) => {
        const box = el.querySelector(`[data-beat="${name}"]`)!.getBoundingClientRect();
        return { top: box.top - origin, middle: box.top - origin + box.height / 2 - vh / 2, end: box.bottom - origin - vh };
      };
      const [arrival, lamp, wheel, tail, road, fleet, booking] = ["arrival", "lamp", "wheel", "tail", "road", "fleet", "booking"].map(beat);
      const room: Pose = { ...SHOWROOM, az: FULL_TURN };
      // Without motion the road is a still picture: no spinning wheels, no passing lights.
      const drive = cut ? 0 : 1;
      const shots: [number, Partial<Pose>][] = [
        [arrival.top + vh * 0.75, { az: 0.36, el: 0.05, dist: 6.9, ty: 0.7, sweep: 0.8, wordA: 1 }],
        [arrival.top + vh * 0.95, { wordA: 0 }],
        [lamp.middle, { az: 0.5, el: 0.07, dist: 4.4, tx: -0.8, ty: 0.86, tz: 2.3, sweep: 1.9 }],
        [wheel.middle, { az: 1.72, el: 0.05, dist: 5.6, tx: 0.98, ty: 0.55, tz: -1.45, sweep: 3.3 }],
        [tail.middle, { az: 3.48, el: 0.1, dist: 5.2, tx: 0.86, ty: 0.84, tz: -2.35, sweep: 4.7, dusk: 0, drive: 0 }],
        [road.top, { az: 4.1, el: 0.1, dist: 8.2, tx: 0, ty: 1, tz: 0, sweep: 5.6, dusk: 0.75, drive: drive * 0.7, wordB: 0, wordX: 0.55 }],
        [road.top + vh * 0.55, { az: 5.5, el: 0.03, dist: 8, ty: 1.15, dusk: 1, drive, wordB: 1, wordX: 0.24 }],
        [road.end, { az: 5.86, el: 0.035, dist: 6.6, ty: 1.02, sweep: 7, wordB: 1, wordX: -0.24, dim: 0 }],
        [fleet.top - vh * 0.42, { az: 6.12, dist: 5.6, dim: 1, wordB: 0 }],
        [fleet.top - vh * 0.36, { ...room, dim: 1, wordX: 0 }],
        [fleet.top + vh * 0.04, { ...room }],
        [fleet.end, { ...room }],
        [booking.top + vh * 0.1, { ...room, dist: 10.2, ty: 0.98 }],
        [booking.top + vh * 0.9, { ...room, dist: 9.4, ty: 0.62, dim: 0.28 }],
        [Math.max(booking.top + vh, height - vh), { ...room, dist: 9.4, ty: 0.62, dim: 0.28 }],
      ];
      film?.scrollTrigger?.kill();
      film?.kill();
      Object.assign(stage.pose, ARRIVAL);
      film = gsap.timeline({ scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: true, invalidateOnRefresh: false } });
      let from: Pose = { ...ARRIVAL };
      let at = 0;
      for (const [position, change] of shots) {
        const to = { ...from, ...change };
        const time = Math.max(at + 1, position);
        film.fromTo(stage.pose, from, { ...to, duration: time - at, ease: cut ? "steps(1)" : "sine.inOut", immediateRender: false }, at);
        from = to;
        at = time;
      }
      film.set({}, {}, Math.max(at, height - vh));
      ScrollTrigger.refresh();
    };

    build();
    const observer = new ResizeObserver(() => build());
    observer.observe(el);

    // Copy in the pinned scenes turns in from depth, and leaves again in reverse.
    const ctx = gsap.context(() => {
      if (cut) return;
      gsap.utils.toArray<HTMLElement>("[data-scene]").forEach((scene) => {
        const lines = scene.querySelectorAll("[data-line]");
        const rules = scene.querySelectorAll("[data-draw]");
        const tl = gsap.timeline({ scrollTrigger: { trigger: scene, start: "top 12%", end: "bottom 78%", toggleActions: "play reverse play reverse" } });
        if (rules.length) tl.fromTo(rules, { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: "power3.inOut" });
        if (lines.length) tl.fromTo(lines, { yPercent: 70, rotateX: -75, opacity: 0, transformPerspective: 900, transformOrigin: "50% 100%" }, { yPercent: 0, rotateX: 0, opacity: 1, duration: 0.8, stagger: 0.07, ease: "power3.out" }, 0.12);
      });
      const hero = el.querySelector("[data-hero]");
      if (hero) gsap.to(hero, { yPercent: -26, opacity: 0, ease: "none", scrollTrigger: { trigger: '[data-beat="arrival"]', start: "top top", end: "55% top", scrub: true } });
      const way = el.querySelector("[data-way]");
      if (way) gsap.fromTo(way, { xPercent: 9 }, { xPercent: 0, ease: "none", scrollTrigger: { trigger: '[data-beat="road"]', start: "top top", end: "bottom bottom", scrub: true } });
    }, el);

    return () => {
      observer.disconnect();
      ctx.revert();
      film?.scrollTrigger?.kill();
      film?.kill();
      Object.assign(stage.pose, ARRIVAL);
    };
  }, []);
  return <div ref={root}>{children}</div>;
}
