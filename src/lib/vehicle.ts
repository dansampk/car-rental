import type { Vehicle } from "@/lib/types";

export const vehicleName = (v: Pick<Vehicle, "make" | "model">) => `${v.make} ${v.model}`.trim();

/** Only specifications the business has confirmed in the database. */
export function vehicleSpecs(v: Vehicle): { label: string; value: string }[] {
  return [
    { label: "Seats", value: v.seats?.toString() },
    { label: "Transmission", value: v.transmission },
    { label: "Fuel", value: v.fuel },
    { label: "Model year", value: v.model_year?.toString() },
  ].filter((s): s is { label: string; value: string } => Boolean(s.value));
}
