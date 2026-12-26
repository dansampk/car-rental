import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { signOut } from "@/app/admin/actions";
import { AdminNav } from "@/components/admin/nav";
import { Wordmark } from "@/components/site/wordmark";
import { requireAdmin } from "@/lib/auth";

// Every admin request is checked against the database, so nothing here is prerendered.
export const instant = false;

export default function PanelLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={<p className="p-8 text-fog">Loading admin…</p>}><Panel>{children}</Panel></Suspense>;
}

async function Panel({ children }: { children: ReactNode }) {
  const { email } = await requireAdmin();
  return (
    <>
      <header className="border-b border-white/12 bg-coal">
        <div className="shell flex flex-wrap items-center justify-between gap-4 pt-5 pb-3">
          <Link href="/" aria-label="View website"><Wordmark /></Link>
          <form action={signOut} className="flex items-center gap-4 text-sm text-fog"><span className="hidden sm:inline">{email}</span><button className="underline-grow min-h-10">Sign out</button></form>
        </div>
        <div className="shell"><AdminNav /></div>
      </header>
      <main className="shell py-10">{children}</main>
    </>
  );
}
