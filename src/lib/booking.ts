/** Pure booking rules, shared by the browser and the server. Dates are `YYYY-MM-DD` strings. */

export const MAX_RENTAL_DAYS = 365;
const DAY = 86_400_000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Today's date in Karachi, whatever timezone the visitor is in. */
export function todayInKarachi(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(now);
}

export function parseDate(value: string): Date | null {
  if (!ISO_DATE.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) ? date : null;
}

export function addDays(value: string, days: number): string {
  return new Date(Date.parse(`${value}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);
}

/** Billable days. Collecting and returning on the same day counts as one day. */
export function rentalDays(pickup: string, returned: string): number | null {
  const from = parseDate(pickup);
  const to = parseDate(returned);
  if (!from || !to || to < from) return null;
  return Math.max(1, Math.round((to.getTime() - from.getTime()) / DAY));
}

export function dateError(pickup: string, returned: string, today: string): string | null {
  if (!parseDate(pickup)) return "Choose a pickup date.";
  if (pickup < today) return "Pickup date can't be in the past.";
  if (!parseDate(returned)) return "Choose a return date.";
  if (returned < pickup) return "Return date can't be before pickup.";
  if ((rentalDays(pickup, returned) ?? 0) > MAX_RENTAL_DAYS) return "For rentals longer than a year, please contact us.";
  return null;
}

export const formatPKR = (amount: number) => `PKR ${amount.toLocaleString("en-US")}`;
export const pluralDays = (days: number) => `${days} ${days === 1 ? "day" : "days"}`;

export function formatDate(value: string): string {
  const date = parseDate(value);
  if (!date) return "";
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
}

export type BookingDetails = {
  reference?: string;
  name?: string;
  vehicle?: string;
  category?: string;
  pickupDate?: string;
  returnDate?: string;
  days?: number | null;
  total?: number | null;
  pickupLocation?: string;
  dropoffLocation?: string;
  message?: string;
};

export function bookingMessage(d: BookingDetails): string {
  const lines: [string, string | undefined | null | false][] = [
    ["Reference", d.reference],
    ["Name", d.name],
    ["Vehicle", d.vehicle],
    ["Category", !d.vehicle && d.category],
    ["Pickup date", d.pickupDate && formatDate(d.pickupDate)],
    ["Return date", d.returnDate && formatDate(d.returnDate)],
    ["Duration", d.days ? pluralDays(d.days) : null],
    ["Estimated amount", d.total ? formatPKR(d.total) : null],
    ["Pickup location", d.pickupLocation],
    ["Drop-off location", d.dropoffLocation],
    ["Message", d.message],
  ];
  const details = lines.filter(([, v]) => v && String(v).trim()).map(([k, v]) => `${k}: ${String(v).trim()}`);
  return ["Assalam-o-Alaikum, I would like to book a car with Sufyan Car Rental.", ...(details.length ? ["", ...details] : [])].join("\n");
}

/** Normalises a number for wa.me, or returns null when it can't be one. */
export function whatsappNumber(raw: string | null | undefined): string | null {
  const digits = (raw ?? "").replace(/\D/g, "").replace(/^00/, "").replace(/^0(?=3\d{9}$)/, "92");
  return /^[1-9]\d{9,14}$/.test(digits) ? digits : null;
}

export function whatsappLink(number: string, details: BookingDetails = {}): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(bookingMessage(details))}`;
}
