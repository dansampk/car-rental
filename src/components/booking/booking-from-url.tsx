"use client";

import { useSearchParams } from "next/navigation";
import type { Category } from "@/lib/types";
import { BookingForm, HANDOVER, type BookableVehicle, type BookingValues } from "./booking-form";

/** Prefills the booking form from links such as /book?vehicle=toyota-prado. */
export function BookingFromUrl({ vehicles, categories, whatsapp }: { vehicles: BookableVehicle[]; categories: Category[]; whatsapp: string | null }) {
  const params = useSearchParams();
  const initial: Partial<BookingValues> = {};
  for (const key of HANDOVER) initial[key] = (params.get(key) ?? "").slice(0, 120);
  if (!vehicles.some((v) => v.slug === initial.vehicle)) initial.vehicle = "";
  if (!categories.some((c) => c.slug === initial.category)) initial.category = "";
  return <BookingForm key={params.toString()} mode="full" vehicles={vehicles} categories={categories} whatsapp={whatsapp} initial={initial} />;
}
