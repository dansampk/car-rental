"use client";

import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Wordmark } from "./wordmark";

const NAV = [
  { href: "/fleet", label: "Fleet" },
  { href: "/#why-us", label: "Why us" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#faq", label: "FAQ" },
];

/** Which homepage section currently sits around the middle of the screen. */
function useActiveSection(pathname: string) {
  const [active, setActive] = useState("");
  useEffect(() => {
    if (pathname !== "/") return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(e.target.id);
          else setActive((cur) => (cur === e.target.id ? "" : cur));
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    for (const id of ["fleet", "why-us", "how-it-works", "faq"]) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => { observer.disconnect(); setActive(""); };
  }, [pathname]);
  return active;
}

export function Header() {
  const pathname = usePathname();
  const active = useActiveSection(pathname);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    root.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    const wide = matchMedia("(min-width: 64rem)");
    const onWide = () => wide.matches && setOpen(false);
    document.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      root.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  // Unlock scrolling before the link acts, otherwise jumping to a section on this page goes nowhere.
  const follow = () => {
    document.documentElement.style.overflow = "";
    setOpen(false);
  };

  const isActive = (href: string) => (href === "/fleet" ? pathname.startsWith("/fleet") || active === "fleet" : active !== "" && href === `/#${active}`);
  const solid = scrolled || open;

  return (
    <header className={`site-header fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color] duration-500 ${solid ? "border-white/10 bg-ink/92 backdrop-blur-md" : "border-transparent"}`}>
      <div className={`shell flex items-center justify-between transition-[height] duration-500 ${solid ? "h-16" : "h-20 lg:h-24"}`}>
        <Link href="/" aria-label="Sufyan Car Rental, Karachi, home" onClick={follow}><Wordmark /></Link>
        <nav aria-label="Main" className="hidden items-center gap-9 lg:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} data-active={isActive(n.href)} aria-current={pathname === n.href ? "page" : undefined} className="underline-grow">{n.label}</Link>
          ))}
          <Link href="/book" className="btn btn-solid min-h-11 py-2">Book your ride</Link>
        </nav>
        <button ref={toggle} type="button" className="-mr-2 grid size-12 place-items-center lg:hidden" aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
          {open ? <X /> : <Menu />}
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            className="shell flex h-[calc(100dvh-4rem)] flex-col justify-between overflow-y-auto bg-ink pt-6 pb-8 lg:hidden"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}
          >
            <nav aria-label="Mobile">
              {[{ href: "/", label: "Home" }, ...NAV].map((n, i) => (
                <motion.div key={n.href} className="border-b border-white/12" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + i * 0.05, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}>
                  <Link href={n.href} onClick={follow} className="wide block py-4 text-[1.7rem] font-semibold tracking-tight">{n.label}</Link>
                </motion.div>
              ))}
            </nav>
            <Link href="/book" onClick={follow} className="btn btn-solid mt-8 w-full">Book your ride</Link>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
