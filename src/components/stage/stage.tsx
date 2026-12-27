"use client";

import dynamic from "next/dynamic";
import Image, { type StaticImageData } from "next/image";
import { useReducedMotion } from "@/components/motion/use-reduced-motion";
import { Component, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { stage, stageInfo, type Slot } from "./state";

const StageCanvas = dynamic(() => import("./canvas"), { ssr: false });

function hasWebGL() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

/** A failure in the 3D scene falls back to the still photo and leaves the page usable. */
class Guard extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  componentDidCatch(error: unknown) {
    console.warn("3D scene unavailable, showing still images instead.", error);
    stageInfo.set({ failed: true });
  }
  render() { return this.state.broken ? null : this.props.children; }
}

export const useStageInfo = () => useSyncExternalStore(stageInfo.subscribe, stageInfo.get, stageInfo.get);

/**
 * A full-screen 3D scene that stays put while `children` scroll over it.
 * Rendering stops as soon as the scene leaves the viewport or the tab is hidden.
 */
export function Stage({ items, car = false, poster, children, className = "" }: { items: (Slot & { name: string })[]; car?: boolean; poster: StaticImageData; children: ReactNode; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const info = useStageInfo();
  // Next.js keeps visited pages mounted but hidden; a new key gives the page a fresh canvas when it returns.
  const [run, setRun] = useState(0);
  const [active, setActive] = useState(true);

  useEffect(() => {
    stageInfo.set({ ready: false, failed: !hasWebGL(), progress: 0 });
    // The page itself comes first: the scene starts once everything else has loaded and the browser is idle.
    let idle = 0;
    const start = () => {
      idle = "requestIdleCallback" in window ? requestIdleCallback(() => setRun((r) => r + 1), { timeout: 1200 }) : (window as Window).setTimeout(() => setRun((r) => r + 1), 200);
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    const el = root.current!;
    let near = true;
    const update = () => setActive(near && !document.hidden);
    const observer = new IntersectionObserver(([e]) => { near = e.isIntersecting; update(); });
    observer.observe(el);
    document.addEventListener("visibilitychange", update);
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      stage.pointer.x = (e.clientX / innerWidth) * 2 - 1;
      stage.pointer.y = 1 - (e.clientY / innerHeight) * 2;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      window.removeEventListener("load", start);
      if ("cancelIdleCallback" in window) cancelIdleCallback(idle);
      else clearTimeout(idle);
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("pointermove", move);
      setRun(0);
    };
  }, []);

  const live = run > 0 && !info.failed;
  return (
    <div ref={root} data-stage={live && info.ready ? "live" : info.failed ? "still" : "loading"} className={`group/stage relative ${className}`}>
      <div className="sticky top-0 h-svh overflow-hidden bg-ink">
        <div className="absolute inset-0"><Image src={poster} alt="" fill preload fetchPriority="high" placeholder="blur" sizes="100vw" className="object-cover" /></div>
        {live && (
          <div className={`absolute inset-0 transition-opacity duration-[1400ms] ${info.ready ? "opacity-100" : "opacity-0"}`}>
            <Guard><StageCanvas key={run} items={items} car={car} active={active} still={Boolean(reduce)} /></Guard>
          </div>
        )}
        <div className="grain pointer-events-none absolute inset-0" />
      </div>
      <div className="relative z-10 -mt-[100svh]">{children}</div>
    </div>
  );
}
