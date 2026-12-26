"use server";

import { z } from "zod";
import { dateError, todayInKarachi } from "@/lib/booking";
import { publicClient } from "@/lib/supabase/public";

const text = (min: number, max: number, message: string) => z.string().trim().min(min, message).max(max, "That's too long.");

const Reservation = z.object({
  vehicle: z.string().max(120),
  category: z.string().max(60),
  name: text(2, 80, "Enter your name."),
  phone: z.string().transform((v) => v.replace(/\D/g, "")).refine((v) => v.length >= 10 && v.length <= 15, "Enter a valid phone number."),
  pickupLocation: text(2, 120, "Enter a pickup location."),
  dropoffLocation: text(2, 120, "Enter a drop-off location."),
  pickupDate: z.string(),
  returnDate: z.string(),
  message: z.string().trim().max(600, "Keep the message under 600 characters."),
  website: z.string(),
});

export type ReservationInput = z.input<typeof Reservation>;
export type ReservationField = keyof ReservationInput | "dates";
export type ReservationResult =
  | { ok: true; reference: string; vehicle: string | null; days: number; total: number | null }
  | { ok: false; errors: Partial<Record<ReservationField, string>>; error?: string };

const DATABASE_ERRORS: Record<string, string> = {
  RATE_LIMITED: "You've sent several requests in the last hour. Please wait a little before sending another.",
  VEHICLE_UNAVAILABLE: "This vehicle can't be booked right now. Please choose another one.",
};

/** Stores a reservation request. It is a request, not a confirmed booking. */
export async function submitReservation(input: ReservationInput): Promise<ReservationResult> {
  const parsed = Reservation.safeParse(input);
  if (!parsed.success) {
    const errors: Partial<Record<ReservationField, string>> = {};
    for (const issue of parsed.error.issues) errors[issue.path[0] as ReservationField] ??= issue.message;
    return { ok: false, errors };
  }
  const r = parsed.data;
  const invalidDates = dateError(r.pickupDate, r.returnDate, todayInKarachi());
  if (invalidDates) return { ok: false, errors: { dates: invalidDates } };
  // Hidden field that only automated submissions fill in.
  if (r.website) return { ok: false, errors: {}, error: "Your request couldn't be sent. Please try again." };

  const { data, error } = await publicClient()
    .rpc("create_reservation", {
      p_vehicle_slug: r.vehicle, p_category: r.category, p_customer_name: r.name, p_phone: r.phone,
      p_pickup_location: r.pickupLocation, p_dropoff_location: r.dropoffLocation,
      p_pickup_date: r.pickupDate, p_return_date: r.returnDate, p_message: r.message,
    })
    .single<{ reference: string; vehicle_name: string | null; days: number; estimated_total: number | null }>();

  if (error || !data) {
    const known = DATABASE_ERRORS[error?.message ?? ""];
    if (!known) console.error("Reservation failed:", error?.message);
    return { ok: false, errors: {}, error: known ?? "Your request couldn't be sent. Please check your connection and try again." };
  }
  return { ok: true, reference: data.reference, vehicle: data.vehicle_name, days: data.days, total: data.estimated_total };
}
