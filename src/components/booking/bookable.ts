import type { ShowroomItem } from "@/lib/showroom";
import type { BookableVehicle } from "./booking-form";

export const bookable = (items: ShowroomItem[]): BookableVehicle[] =>
  items
    .filter((v) => v.status !== "maintenance")
    .map((v) => ({ slug: v.slug, name: v.name, rate: v.rate, categories: v.categories, image: v.image || null, cutout: v.cutout }));
