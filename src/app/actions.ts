"use server";

import { z } from "zod";
import { dateError, rentalDays, todayInKarachi } from "@/lib/booking";
import { getVehicle } from "@/lib/data";
import { vehicleName } from "@/lib/vehicle";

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

/**
 * DEMO: checks the request and works out the price, but saves and sends nothing.
 * To go live, store the request where the reference is created below.
 */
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

  const vehicle = r.vehicle ? await getVehicle(r.vehicle) : null;
  if (r.vehicle && (!vehicle || vehicle.status === "maintenance")) {
    return { ok: false, errors: {}, error: "This vehicle can't be booked right now. Please choose another one." };
  }
  const days = rentalDays(r.pickupDate, r.returnDate) ?? 1;
  const reference = `SCR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  return { ok: true, reference, vehicle: vehicle && vehicleName(vehicle), days, total: vehicle && vehicle.daily_rate * days };
}
