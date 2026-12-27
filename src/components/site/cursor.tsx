"use client";

import { useEffect, useRef } from "react";

/**
 * Desktop cursor. The system pointer stays for precision; a ring trails behind it,
 * snaps around buttons and links, and becomes a label over [data-cursor] areas.
 */
export function Cursor() {
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ring.current;
    const text = label.current;
    if (!el || !text || !matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    const s = { x: -100, y: -100, w: 34, h: 34, tx: -100, ty: -100, tw: 34, th: 34 };
    let target: Element | null = null;
    let frame = 0;
    let idle = 0;
    const measure = () => {
      if (el.dataset.mode === "snap" && target) {
        const r = target.getBoundingClientRect();
        // The button may disappear under the pointer, for example once a form is sent.
        if (!r.width) { target = null; el.dataset.mode = "idle"; el.style.opacity = "0"; return; }
        s.tx = r.left + r.width / 2; s.ty = r.top + r.height / 2; s.tw = r.width + 12; s.th = r.height + 12;
      }
    };
    const paint = () => {
      measure();
      const k = 0.2;
      s.x += (s.tx - s.x) * k; s.y += (s.ty - s.y) * k; s.w += (s.tw - s.w) * k; s.h += (s.th - s.h) * k;
      el.style.transform = `translate3d(${s.x - s.w / 2}px, ${s.y - s.h / 2}px, 0)`;
      el.style.width = `${s.w}px`;
      el.style.height = `${s.h}px`;
      idle = Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y) + Math.abs(s.tw - s.w) < 0.1 ? idle + 1 : 0;
      frame = idle > 20 && el.dataset.mode !== "snap" ? 0 : requestAnimationFrame(paint);
    };
    const wake = () => { idle = 0; if (!frame) frame = requestAnimationFrame(paint); };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const over = e.target as Element;
      const button = over.closest(".btn, [data-snap]");
      const area = over.closest<HTMLElement>("[data-cursor]");
      const interactive = over.closest("a, button, input, select, textarea, label, summary");
      if (button) { target = button; el.dataset.mode = "snap"; }
      else if (area && (!interactive || interactive === area || interactive.contains(area))) {
        el.dataset.mode = "label";
        if (text.textContent !== area.dataset.cursor) text.textContent = area.dataset.cursor ?? "";
        s.tw = s.th = 84;
      } else { el.dataset.mode = interactive ? "over" : "idle"; s.tw = s.th = interactive ? 14 : 34; }
      if (el.dataset.mode !== "snap") { s.tx = e.clientX; s.ty = e.clientY; }
      el.style.opacity = "1";
      wake();
    };
    const hide = () => { el.style.opacity = "0"; };
    const press = (e: PointerEvent) => el.toggleAttribute("data-down", e.type === "pointerdown");
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("scroll", wake, { passive: true });
    document.documentElement.addEventListener("pointerleave", hide);
    document.addEventListener("pointerdown", press);
    document.addEventListener("pointerup", press);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", move);
      document.removeEventListener("scroll", wake);
      document.documentElement.removeEventListener("pointerleave", hide);
      document.removeEventListener("pointerdown", press);
      document.removeEventListener("pointerup", press);
    };
  }, []);
  return <div ref={ring} aria-hidden data-mode="idle" className="cursor-ring"><span ref={label} /></div>;
}
