import "server-only";
import content from "@/data/content.json";
import vehicles from "@/data/vehicles.json";
import { whatsappNumber } from "@/lib/booking";
import type { Category, Faq, SiteSettings, Testimonial, Vehicle } from "@/lib/types";

/**
 * Every read the website makes. The demo reads the files in src/data; to connect a
 * backend, replace the bodies here and keep the return types.
 */
export async function getVehicles(): Promise<Vehicle[]> {
  return vehicles as Vehicle[];
}

export async function getVehicle(slug: string): Promise<Vehicle | null> {
  return (await getVehicles()).find((v) => v.slug === slug) ?? null;
}

export async function getCategories(): Promise<Category[]> {
  return content.categories;
}

export async function getTestimonials(): Promise<Testimonial[]> {
  return content.testimonials;
}

export async function getFaqs(): Promise<Faq[]> {
  return content.faqs;
}

export async function getSettings(): Promise<SiteSettings & { whatsapp: string | null }> {
  const settings: SiteSettings = content.settings;
  return { ...settings, whatsapp: whatsappNumber(settings.whatsapp_number) ?? whatsappNumber(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER) };
}

/** Vehicles that share a category, closest in price first. */
export function relatedVehicles(vehicle: Vehicle, all: Vehicle[], count = 3): Vehicle[] {
  const shared = (v: Vehicle) => v.categories.filter((c) => vehicle.categories.includes(c)).length;
  const gap = (v: Vehicle) => Math.abs(v.daily_rate - vehicle.daily_rate);
  return all
    .filter((v) => v.slug !== vehicle.slug)
    .sort((a, b) => shared(b) - shared(a) || gap(a) - gap(b))
    .slice(0, count);
}
