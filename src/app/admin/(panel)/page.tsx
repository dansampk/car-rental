import type { Metadata } from "next";
import Link from "next/link";
import { setReservationStatus } from "@/app/admin/actions";
import { AdminForm } from "@/components/admin/admin-form";
import { requireAdmin } from "@/lib/auth";
import { formatDate, formatPKR, pluralDays, whatsappNumber } from "@/lib/booking";
import { getSettings } from "@/lib/data";
import { RESERVATION_STATUSES, type Reservation, type ReservationStatus } from "@/lib/types";

// Every admin request is checked against the database, so nothing here is prerendered.
export const instant = false;

export const metadata: Metadata = { title: "Reservations" };
const PAGE = 25;
const title = (s: string) => s[0].toUpperCase() + s.slice(1);
const received = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" });

export default async function ReservationsPage({ searchParams }: PageProps<"/admin">) {
  const { supabase } = await requireAdmin();
  const query = await searchParams;
  const status = RESERVATION_STATUSES.find((s) => s === query.status) as ReservationStatus | undefined;
  const page = Math.max(1, Math.min(1000, Math.trunc(Number(query.page)) || 1));
  let request = supabase.from("reservations").select("*", { count: "exact" }).order("created_at", { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1);
  if (status) request = request.eq("status", status);
  const [{ data, count, error }, settings] = await Promise.all([request, getSettings()]);
  // PostgREST reports a page past the end as an error; show it as empty instead.
  if (error && error.code !== "PGRST103") throw new Error(error.message);
  const rows = (data ?? []) as Reservation[];
  const pageLink = (p: number) => `/admin?${new URLSearchParams({ ...(status && { status }), page: String(p) })}`;

  return (
    <>
      {!settings.whatsapp && <p className="mb-8 rounded-edge border border-signal/60 p-4">WhatsApp buttons are hidden on the website because no number is set. <Link href="/admin/settings" className="underline underline-offset-4">Add your WhatsApp number</Link>.</p>}
      <h1 className="display-md">Reservation requests</h1>
      <div className="my-6 flex flex-wrap gap-2">
        {[undefined, ...RESERVATION_STATUSES].map((s) => (
          <Link key={s ?? "all"} href={s ? `/admin?status=${s}` : "/admin"} aria-current={s === status ? "page" : undefined} className={`rounded-edge border px-3.5 py-2 text-sm ${s === status ? "border-signal" : "border-steel text-fog hover:text-snow"}`}>{s ? title(s) : "All"}</Link>
        ))}
      </div>
      {rows.length === 0 && <p className="border-t border-white/12 py-10 text-fog">{status ? `No ${status} requests.` : "No requests yet. New ones from the website appear here."}</p>}
      <ul>
        {rows.map((r) => {
          const wa = whatsappNumber(r.phone);
          return (
            <li key={r.id} className="grid gap-x-8 gap-y-4 border-t border-white/12 py-6 lg:grid-cols-[1.1fr_1.5fr_1.2fr_11rem]">
              <div>
                <p className="font-semibold">{r.customer_name}</p>
                <p><a href={`tel:${r.phone}`} className="underline underline-offset-4">{r.phone}</a>{wa && <>, <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">WhatsApp</a></>}</p>
                <p className="mt-1 text-sm text-fog">{r.reference}, {received.format(new Date(r.created_at))}</p>
              </div>
              <div>
                <p className="font-semibold">{r.vehicle_name ?? `Any vehicle${r.category ? ` in ${r.category}` : ""}`}</p>
                <p>{formatDate(r.pickup_date)} to {formatDate(r.return_date)}</p>
                <p className="mt-1 text-sm text-fog">{pluralDays(r.days)}{r.estimated_total ? `, estimated ${formatPKR(r.estimated_total)}` : ""}</p>
              </div>
              <div className="wrap-anywhere">
                <p>{r.pickup_location === r.dropoff_location ? r.pickup_location : `${r.pickup_location} to ${r.dropoff_location}`}</p>
                {r.message && <p className="mt-1 text-sm text-fog">{r.message}</p>}
              </div>
              <AdminForm key={r.status} action={setReservationStatus} auto submit="" footer="mt-1.5">
                <input type="hidden" name="id" value={r.id} />
                <select name="status" defaultValue={r.status} aria-label={`Status of ${r.reference}`} className="field min-h-11 py-2">
                  {RESERVATION_STATUSES.map((s) => <option key={s} value={s}>{title(s)}</option>)}
                </select>
              </AdminForm>
            </li>
          );
        })}
      </ul>
      {(page > 1 || (count ?? 0) > page * PAGE) && (
        <div className="mt-6 flex gap-3">
          {page > 1 && <Link className="btn btn-line" href={pageLink(page - 1)}>Newer</Link>}
          {(count ?? 0) > page * PAGE && <Link className="btn btn-line" href={pageLink(page + 1)}>Older</Link>}
        </div>
      )}
    </>
  );
}
