"use client";

import { useRef, useState, useTransition, type ComponentProps, type ReactNode } from "react";
import type { ActionResult } from "@/app/admin/actions";

type Props = Omit<ComponentProps<"form">, "action" | "onSubmit"> & {
  action: (form: FormData) => Promise<ActionResult | void>;
  submit: ReactNode;
  confirm?: string;
  submitClass?: string;
  resetOnSuccess?: boolean;
  /** Submit as soon as a field changes, for single-select forms. */
  auto?: boolean;
  footer?: string;
};

/** Runs a server action, keeps what was typed if it fails, and reports the outcome in place. */
export function AdminForm({ action, submit, confirm: question, submitClass = "btn btn-solid min-h-11 py-2", resetOnSuccess, auto, footer = "mt-5", children, ...rest }: Props) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  const form = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={form}
      {...rest}
      onChange={auto ? () => form.current?.requestSubmit() : undefined}
      onSubmit={(e) => {
        e.preventDefault();
        if (pending || (question && !window.confirm(question))) return;
        const data = new FormData(e.currentTarget);
        start(async () => {
          try {
            const res = await action(data);
            setResult(res ?? null);
            if (res?.ok && resetOnSuccess) form.current?.reset();
          } catch (error) {
            // Redirects travel as errors with a digest and must keep propagating.
            if (typeof error === "object" && error && "digest" in error && String(error.digest).startsWith("NEXT_")) throw error;
            setResult({ ok: false, message: "Something went wrong. Check your connection and try again." });
          }
        });
      }}
    >
      {children}
      <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 ${footer}`}>
        {!auto && <button type="submit" disabled={pending} className={submitClass}>{pending ? "Working…" : submit}</button>}
        <p role="status" className={`text-sm ${result?.ok ? "text-alloy" : "text-danger"}`}>{auto && pending ? "Saving…" : result?.message}</p>
      </div>
    </form>
  );
}
