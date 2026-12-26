"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [["/admin", "Reservations"], ["/admin/vehicles", "Vehicles"], ["/admin/categories", "Categories"], ["/admin/content", "Reviews and FAQ"], ["/admin/settings", "Settings"]];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
      {LINKS.map(([href, label]) => {
        const active = href === "/admin" ? path === href : path.startsWith(href);
        return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`shrink-0 border-b-2 px-3 py-3.5 ${active ? "border-signal" : "border-transparent text-fog hover:text-snow"}`}>{label}</Link>;
      })}
    </nav>
  );
}
