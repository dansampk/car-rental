"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState, type KeyboardEvent } from "react";
import { addDays, formatDate, MAX_RENTAL_DAYS } from "@/lib/booking";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const monthOf = (d: string) => d.slice(0, 7);
function shiftMonth(month: string, by: number) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
}
const monthTitle = (month: string) => new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));
function monthDays(month: string) {
  const [y, m] = month.split("-").map(Number);
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const offset = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  return { offset, days: Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`) };
}

type Props = { from: string; to: string; today: string; picking: "from" | "to"; onPick: (date: string) => void };

/** Two-month calendar (one on phones). Days before `today`, or before pickup while choosing the return, are disabled. */
export function RangeCalendar({ from, to, today, picking, onPick }: Props) {
  const [month, setMonth] = useState(monthOf((picking === "to" && to) || from || today));
  const [hover, setHover] = useState("");
  const [cursor, setCursor] = useState((picking === "to" && to) || from || today);
  const root = useRef<HTMLDivElement>(null);
  const min = picking === "to" && from ? from : today;
  const max = addDays(picking === "to" && from ? from : today, MAX_RENTAL_DAYS);
  const end = to || (picking === "to" && hover > from ? hover : "");

  const onKey = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!step) return;
    e.preventDefault();
    let next = addDays(cursor, step);
    if (next < min) next = min;
    if (next > max) next = max;
    setCursor(next);
    if (monthOf(next) < month || monthOf(next) > month) setMonth(monthOf(next));
    requestAnimationFrame(() => root.current?.querySelector<HTMLButtonElement>(`[data-date="${next}"]`)?.focus());
  };

  return (
    <div ref={root} className="border border-white/20 bg-ink/55 p-4 sm:p-6" onKeyDown={onKey} onPointerLeave={() => setHover("")}>
      <div className="mb-4 flex items-center justify-between">
        <p className="font-semibold">{picking === "from" ? "Choose your pickup date" : "Choose your return date"}</p>
        <div className="flex gap-1">
          <button type="button" aria-label="Previous month" disabled={month <= monthOf(today)} onClick={() => setMonth(shiftMonth(month, -1))} className="grid size-11 place-items-center rounded-edge hover:bg-graphite disabled:opacity-25"><ChevronLeft className="size-5" /></button>
          <button type="button" aria-label="Next month" disabled={shiftMonth(month, 1) > monthOf(max)} onClick={() => setMonth(shiftMonth(month, 1))} className="grid size-11 place-items-center rounded-edge hover:bg-graphite disabled:opacity-25"><ChevronRight className="size-5" /></button>
        </div>
      </div>
      <div className="grid gap-8 md:grid-cols-2">
        {[month, shiftMonth(month, 1)].map((m, side) => {
          const { offset, days } = monthDays(m);
          // Exactly one day is tabbable; arrow keys move between the rest.
          const tabbable = monthOf(cursor) === m && cursor >= min ? cursor : side === 0 && ![month, shiftMonth(month, 1)].includes(monthOf(cursor)) ? days.find((d) => d >= min) : "";
          return (
            <div key={m} className={side === 1 ? "hidden md:block" : ""}>
              <p className="mb-2 text-center" aria-live="polite">{monthTitle(m)}</p>
              <div className="grid grid-cols-7 text-center tabular-nums">
                {WEEKDAYS.map((d) => <span key={d} aria-hidden className="pb-1 text-sm text-fog">{d}</span>)}
                {days.map((d, i) => {
                  const edge = d === from || (to !== "" && d === to);
                  const inside = from !== "" && end !== "" && d > from && d < end;
                  return (
                    <button
                      key={d} type="button" data-date={d} disabled={d < min || d > max} tabIndex={d === tabbable ? 0 : -1}
                      aria-label={formatDate(d)} aria-pressed={edge}
                      style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
                      onPointerEnter={() => setHover(d)} onFocus={() => setCursor(d)} onClick={() => onPick(d)}
                      className={`h-11 transition-colors disabled:text-snow/30 ${edge ? "rounded-edge bg-signal font-semibold text-ink" : inside ? "bg-signal/18" : "rounded-edge enabled:hover:bg-graphite"}`}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
