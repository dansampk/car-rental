"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, CalendarDays, LoaderCircle, Minus, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore, useTransition, type FormEvent, type ReactNode } from "react";
import { submitReservation, type ReservationField, type ReservationResult } from "@/app/actions";
import { Magnetic } from "@/components/motion/pointer";
import { SplitFlap } from "@/components/motion/split-flap";
import { WhatsAppIcon } from "@/components/site/whatsapp-icon";
import { stage } from "@/components/stage/state";
import { addDays, dateError, formatDate, formatPKR, MAX_RENTAL_DAYS, pluralDays, rentalDays, todayInKarachi, whatsappLink, type BookingDetails } from "@/lib/booking";
import type { Category } from "@/lib/types";
import { RangeCalendar } from "./range-calendar";

export type BookableVehicle = { slug: string; name: string; rate: number; categories: string[]; image: string | null; cutout: boolean };
export type BookingValues = {
  vehicle: string; category: string; pickupLocation: string; dropoffLocation: string; pickupDate: string; returnDate: string;
  name: string; phone: string; message: string; website: string;
};
const EMPTY: BookingValues = { vehicle: "", category: "", pickupLocation: "", dropoffLocation: "", pickupDate: "", returnDate: "", name: "", phone: "", message: "", website: "" };
/** Fields the short homepage form hands over to the booking page. */
export const HANDOVER = ["vehicle", "category", "pickupLocation", "dropoffLocation", "pickupDate", "returnDate"] as const;

type Props = {
  vehicles: BookableVehicle[];
  categories: Category[];
  whatsapp: string | null;
  initial?: Partial<BookingValues>;
  /** `start` collects the trip and continues on /book; `full` sends the request. */
  mode: "start" | "full";
};
type Errors = Partial<Record<ReservationField, string>>;

const noSubscription = () => () => {};
/** Empty on the server, so the prerendered page never bakes in a date. */
const useToday = () => useSyncExternalStore(noSubscription, () => todayInKarachi(), () => "");

/** One floating glass layer of the booking console. */
function Panel({ step, title, children, className = "" }: { step: number; title: string; children: ReactNode; className?: string }) {
  return (
    <fieldset className={`glass min-w-0 p-5 sm:p-7 ${className}`}>
      <legend className="float-left mb-5 flex w-full items-baseline gap-3"><span className="figure text-3xl! text-signal!">{step}</span><span className="semiwide text-xl font-semibold tracking-tight">{title}</span></legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  );
}

function Field({ label, error, hint, children, className = "" }: { label: string; error?: string; hint?: ReactNode; className?: string; children: (props: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => ReactNode }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="label">{label}</label>
      {children({ id, "aria-invalid": Boolean(error), "aria-describedby": error ? `${id}-error` : undefined })}
      {error ? <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">{error}</p> : hint}
    </div>
  );
}

export function BookingForm({ vehicles, categories, whatsapp, initial, mode }: Props) {
  const router = useRouter();
  const uid = useId();
  const today = useToday();
  const form = useRef<HTMLFormElement>(null);
  const [v, setV] = useState<BookingValues>({ ...EMPTY, ...initial });
  const [sameDropoff, setSameDropoff] = useState(!initial?.dropoffLocation || initial.dropoffLocation === initial.pickupLocation);
  const [picking, setPicking] = useState<"from" | "to" | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [result, setResult] = useState<Extract<ReservationResult, { ok: true }> | null>(null);
  const [failure, setFailure] = useState("");
  const [pending, startTransition] = useTransition();

  const set = <K extends keyof BookingValues>(key: K, value: BookingValues[K]) => {
    setV((cur) => ({ ...cur, [key]: value }));
    setErrors((cur) => ({ ...cur, [key]: undefined }));
  };

  const used = categories.filter((c) => vehicles.some((x) => x.categories.includes(c.slug)));
  const choices = v.category ? vehicles.filter((x) => x.categories.includes(v.category)) : vehicles;
  const vehicle = vehicles.find((x) => x.slug === v.vehicle);
  const category = categories.find((c) => c.slug === v.category);
  const days = rentalDays(v.pickupDate, v.returnDate);
  const total = vehicle && days ? vehicle.rate * days : null;
  const lowest = choices.length ? Math.min(...choices.map((x) => x.rate)) : null;
  const dropoffLocation = sameDropoff ? v.pickupLocation : v.dropoffLocation;

  const details: BookingDetails = {
    reference: result?.reference, name: v.name, vehicle: vehicle?.name, category: category?.name,
    pickupDate: v.pickupDate, returnDate: v.returnDate, days, total: result ? result.total : total,
    pickupLocation: v.pickupLocation, dropoffLocation, message: v.message,
  };

  // The car being booked stands on the stage behind the form.
  const shown = vehicle?.slug ?? (v.category ? choices[0]?.slug : undefined);
  useEffect(() => {
    const place = () => {
      const top = form.current?.getBoundingClientRect().top;
      if (top === undefined || top > window.innerHeight * 1.02) return;
      // Wide screens keep the heading on the left, so the car stands to the right of it.
      stage.shift = window.innerWidth >= 1024 ? 0.42 : 0;
      const last = stage.lineup.length > 1 ? stage.lineup[Math.round(stage.lane)] : stage.lineup[0];
      const slug = shown ?? last ?? vehicles[0]?.slug;
      if (slug && (stage.lineup.length !== 1 || stage.lineup[0] !== slug)) { stage.lineup = [slug]; stage.lane = 0; }
    };
    place();
    window.addEventListener("scroll", place, { passive: true });
    return () => window.removeEventListener("scroll", place);
  }, [shown, vehicles]);

  function setDays(n: number) {
    if (!v.pickupDate) return;
    setV((cur) => ({ ...cur, returnDate: addDays(cur.pickupDate, Math.max(1, Math.min(MAX_RENTAL_DAYS, n))) }));
    setErrors((cur) => ({ ...cur, dates: undefined }));
  }

  function pick(date: string) {
    setErrors((cur) => ({ ...cur, dates: undefined }));
    if (picking === "to" && v.pickupDate && date >= v.pickupDate) {
      setV((cur) => ({ ...cur, returnDate: date }));
      setPicking(null);
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[data-return]")?.focus());
      return;
    }
    // A new pickup date keeps the return date only while it still makes sense.
    setV((cur) => ({ ...cur, pickupDate: date, returnDate: cur.returnDate >= date ? cur.returnDate : "" }));
    setPicking("to");
  }

  function validate(): Errors {
    const found: Errors = {};
    if (v.pickupLocation.trim().length < 2) found.pickupLocation = "Enter a pickup location.";
    if (!sameDropoff && v.dropoffLocation.trim().length < 2) found.dropoffLocation = "Enter a drop-off location.";
    const dates = dateError(v.pickupDate, v.returnDate, today);
    if (dates) found.dates = dates;
    if (mode === "full") {
      const digits = v.phone.replace(/\D/g, "").length;
      if (v.name.trim().length < 2) found.name = "Enter your name.";
      if (digits < 10 || digits > 15) found.phone = "Enter a valid phone number, for example 03XX XXXXXXX.";
    }
    return found;
  }
  function showErrors(found: Errors) {
    setErrors(found);
    requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"]')?.focus());
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (pending) return;
    setFailure("");
    const found = validate();
    if (Object.values(found).some(Boolean)) return showErrors(found);
    if (mode === "start") {
      const values = { ...v, dropoffLocation };
      const query = new URLSearchParams(HANDOVER.filter((k) => values[k]).map((k) => [k, values[k]]));
      router.push(`/book?${query}`);
      return;
    }
    startTransition(async () => {
      try {
        const res = await submitReservation({ ...v, dropoffLocation });
        if (res.ok) {
          setResult(res);
          window.scrollTo({ top: 0, behavior: "smooth" });
        } else {
          setFailure(res.error ?? "");
          showErrors(res.errors);
        }
      } catch {
        setFailure("Your request couldn't be sent. Please check your connection and try again.");
      }
    });
  }

  if (result) {
    return (
      <div role="status" className="glass max-w-3xl p-6 sm:p-10">
        <span className="blink block h-1.5 w-20 bg-signal" />
        <h2 className="display-lg mt-6">Request received</h2>
        <p className="mt-4 text-lg text-alloy">Thank you, {v.name.trim()}. Your reference is <strong className="text-snow">{result.reference}</strong>. This is a request, and your booking is only confirmed once we reply to you.</p>
        <p className="mt-3 text-snow/75">Demo website: this request was not saved or sent to anyone.</p>
        <Summary className="mt-8 border-y border-white/12 py-6" vehicle={vehicle} category={category?.name} days={result.days} total={result.total} lowest={null} v={v} dropoff={dropoffLocation} />
        <div className="mt-8 flex flex-wrap gap-3">
          {whatsapp && <a href={whatsappLink(whatsapp, details)} target="_blank" rel="noopener noreferrer" className="btn btn-solid"><WhatsAppIcon /> Send details on WhatsApp</a>}
          <Link href="/fleet" className="btn btn-line">Back to the fleet</Link>
          <button type="button" onClick={() => { setResult(null); setV((cur) => ({ ...EMPTY, name: cur.name, phone: cur.phone })); setSameDropoff(true); }} className="btn">Make another request</button>
        </div>
      </div>
    );
  }

  const dateButton = (which: "from" | "to", label: string, value: string) => (
    <div>
      <span className="label" id={`${which}-label`}>{label}</span>
      <button type="button" data-return={which === "to" ? "" : undefined} aria-labelledby={`${which}-label ${which}-value`} aria-expanded={picking === which} data-invalid={Boolean(errors.dates)} aria-describedby={errors.dates ? "dates-error" : undefined}
        onClick={() => setPicking(picking === which ? null : which === "to" && !v.pickupDate ? "from" : which)}
        className={`field flex items-center justify-between gap-3 text-left ${picking === which ? "border-signal" : ""}`}>
        <span id={`${which}-value`} className={value ? "" : "text-[#858b93]"}>{value ? formatDate(value) : "Choose a date"}</span>
        <CalendarDays aria-hidden className="size-4.5 shrink-0 text-fog" />
      </button>
    </div>
  );

  const chip = "relative flex min-h-11 cursor-pointer items-center border px-4 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-signal";
  const chooseCategory = (slug: string) => setV((c) => ({ ...c, category: slug, vehicle: slug && !vehicle?.categories.includes(slug) ? "" : c.vehicle }));

  return (
    <form ref={form} onSubmit={onSubmit} noValidate className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] lg:gap-5">
      <div className="grid min-w-0 gap-4 lg:gap-5">
        <Panel step={1} title="Your car">
          <div role="radiogroup" aria-label="Vehicle category" className="flex flex-wrap gap-2">
            {[{ slug: "", name: "Any category" }, ...used].map((c) => (
              <label key={c.slug} className={`${chip} ${v.category === c.slug ? "border-snow bg-snow text-ink" : "border-white/25 hover:border-white/60"}`}>
                <input type="radio" name={`${uid}-category`} value={c.slug} checked={v.category === c.slug} onChange={() => chooseCategory(c.slug)} className="sr-only" />
                {c.name}
              </label>
            ))}
          </div>
          <div role="radiogroup" aria-label="Vehicle" className="-mx-5 mt-4 flex snap-x gap-2 overflow-x-auto px-5 pt-1 pb-3 sm:-mx-7 sm:px-7">
            {[null, ...choices].map((x) => {
              const on = v.vehicle === (x?.slug ?? "");
              return (
                <label key={x?.slug ?? "any"} className={`group/car relative w-40 shrink-0 cursor-pointer snap-start border p-3 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-signal ${on ? "border-signal bg-white/12" : "border-white/20 hover:border-white/50"}`}>
                  <input type="radio" name={`${uid}-vehicle`} value={x?.slug ?? ""} checked={on} onChange={() => set("vehicle", x?.slug ?? "")} className="sr-only" />
                  <span className="relative block h-16 overflow-hidden">
                    {x?.image
                      ? <Image src={x.image} alt="" fill sizes="10rem" className={`transition-transform duration-500 ease-drive group-hover/car:scale-108 ${x.cutout ? "object-contain" : "object-cover"}`} />
                      : <span aria-hidden className="figure absolute inset-0 grid place-items-center text-5xl!">?</span>}
                  </span>
                  <span className="mt-2 block min-h-[2.5em] leading-tight font-semibold">{x?.name ?? "Help me choose"}</span>
                  <span className="block text-sm tabular-nums text-alloy">{x ? formatPKR(x.rate) : "Tell us what you need"}</span>
                </label>
              );
            })}
          </div>
        </Panel>

        <Panel step={2} title="Your dates">
          <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto]">
            {dateButton("from", "Pickup date", v.pickupDate)}
            {dateButton("to", "Return date", v.returnDate)}
            <div>
              <span className="label" id={`${uid}-days`}>Rental duration</span>
              <div role="group" aria-labelledby={`${uid}-days`} className="flex min-h-12 items-center border border-white/25 bg-ink/40">
                <button type="button" aria-label="One day less" disabled={!days || days <= 1} onClick={() => setDays((days ?? 2) - 1)} className="grid size-12 place-items-center hover:bg-white/10 disabled:opacity-35"><Minus className="size-4" /></button>
                <span className="w-20 text-center tabular-nums" aria-live="polite">{days ? pluralDays(days) : "Days"}</span>
                <button type="button" aria-label="One day more" disabled={!v.pickupDate} onClick={() => setDays((days ?? 0) + 1)} className="grid size-12 place-items-center hover:bg-white/10 disabled:opacity-35"><Plus className="size-4" /></button>
              </div>
            </div>
          </div>
          {errors.dates && <p id="dates-error" className="mt-1.5 text-sm text-danger">{errors.dates}</p>}
          <AnimatePresence initial={false}>
            {picking && today && (
              <motion.div initial={{ height: 0, opacity: 0, rotateX: -18 }} animate={{ height: "auto", opacity: 1, rotateX: 0 }} exit={{ height: 0, opacity: 0, rotateX: -12 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }} style={{ transformPerspective: 1200, transformOrigin: "50% 0%" }} className="overflow-hidden">
                <div className="pt-4"><RangeCalendar key={picking} from={v.pickupDate} to={v.returnDate} today={today} picking={picking} onPick={pick} /></div>
              </motion.div>
            )}
          </AnimatePresence>
        </Panel>

        <Panel step={3} title="Your route">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Pickup location" error={errors.pickupLocation}>
              {(p) => <input {...p} className="field" value={v.pickupLocation} maxLength={120} autoComplete="street-address" placeholder="Area or address in Karachi" onChange={(e) => set("pickupLocation", e.target.value)} />}
            </Field>
            <Field label="Drop-off location" error={errors.dropoffLocation}>
              {(p) => <input {...p} className="field disabled:opacity-60" value={dropoffLocation} disabled={sameDropoff} maxLength={120} placeholder="Area or address in Karachi" onChange={(e) => set("dropoffLocation", e.target.value)} />}
            </Field>
            <label className="-mt-1 flex min-h-8 cursor-pointer items-center gap-3 text-alloy sm:col-start-2">
              <input type="checkbox" checked={sameDropoff} onChange={(e) => { setSameDropoff(e.target.checked); setErrors((c) => ({ ...c, dropoffLocation: undefined })); }} className="size-4.5 accent-signal" />
              Return to the pickup location
            </label>
          </div>
        </Panel>

        {mode === "full" && (
          <Panel step={4} title="About you">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Your name" error={errors.name}>
                {(p) => <input {...p} className="field" value={v.name} maxLength={80} autoComplete="name" onChange={(e) => set("name", e.target.value)} />}
              </Field>
              <Field label="Phone number" error={errors.phone}>
                {(p) => <input {...p} className="field" type="tel" inputMode="tel" value={v.phone} maxLength={24} autoComplete="tel" placeholder="03XX XXXXXXX" onChange={(e) => set("phone", e.target.value)} />}
              </Field>
              <Field label="Message (optional)" error={errors.message} className="sm:col-span-2">
                {(p) => <textarea {...p} className="field min-h-28 resize-y" value={v.message} maxLength={600} placeholder="Anything we should know about your trip" onChange={(e) => set("message", e.target.value)} />}
              </Field>
            </div>
            <div aria-hidden="true" className="absolute -left-[9999px]">
              <label>Website<input tabIndex={-1} autoComplete="off" value={v.website} onChange={(e) => set("website", e.target.value)} /></label>
            </div>
          </Panel>
        )}
      </div>

      <aside aria-label="Booking summary" className="glass p-5 sm:p-7 lg:sticky lg:top-24">
        <Summary vehicle={vehicle} category={category?.name} days={days} total={total} lowest={lowest} v={v} dropoff={dropoffLocation} />
        {failure && <p role="alert" className="mt-5 text-danger">{failure}</p>}
        <div className="mt-6 grid gap-3">
          <Magnetic className="block" strength={0.08}>
            <button type="submit" disabled={pending} className="btn btn-solid w-full">
              {pending ? <><LoaderCircle className="spin" /> Sending request</> : mode === "start" ? <>Continue booking <ArrowRight /></> : "Send booking request"}
            </button>
          </Magnetic>
          {whatsapp && <a href={whatsappLink(whatsapp, details)} target="_blank" rel="noopener noreferrer" className="btn btn-line w-full"><WhatsAppIcon /> Book on WhatsApp</a>}
        </div>
        <p className="mt-4 text-sm text-alloy">This sends a request. We confirm the vehicle and final amount with you before the booking is set.</p>
      </aside>
    </form>
  );
}

function Summary({ vehicle, category, days, total, lowest, v, dropoff, className = "" }: { vehicle?: BookableVehicle; category?: string; days: number | null; total: number | null; lowest: number | null; v: BookingValues; dropoff: string; className?: string }) {
  const rows: [string, string][] = [
    ["Vehicle", vehicle?.name ?? (category ? `${category}, to be chosen` : "To be chosen")],
    ["Dates", v.pickupDate ? `${formatDate(v.pickupDate)}${v.returnDate ? ` to ${formatDate(v.returnDate)}` : ""}` : "Not chosen yet"],
    ["Duration", days ? pluralDays(days) : "Not known yet"],
  ];
  if (v.pickupLocation.trim()) rows.push(["Pickup", v.pickupLocation], ["Drop-off", dropoff || "Not chosen yet"]);
  return (
    <div className={className}>
      <dl className="space-y-2">
        {rows.map(([k, val]) => (
          <div key={k} className="flex justify-between gap-6"><dt className="text-alloy">{k}</dt><dd className="min-w-0 text-right wrap-anywhere">{val}</dd></div>
        ))}
      </dl>
      <div className="mt-5 border-t border-white/20 pt-5" aria-live="polite">
        <p className="text-alloy">{total ? "Estimated total" : vehicle ? "Daily rate" : lowest ? "Rates from" : ""}</p>
        <p className="mt-1 flex items-baseline gap-2"><span className="text-alloy">PKR</span><SplitFlap value={(total ?? vehicle?.rate ?? lowest ?? 0).toLocaleString("en-US")} className="wide text-4xl font-semibold leading-tight tracking-[-0.03em]" /></p>
      </div>
      {total && vehicle && days && <p className="mt-1 text-sm tabular-nums text-alloy">{pluralDays(days)} at {formatPKR(vehicle.rate)}</p>}
    </div>
  );
}
