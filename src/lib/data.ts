import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { publicClient } from "@/lib/supabase/public";
import { whatsappNumber } from "@/lib/booking";
import type { Category, Faq, SiteSettings, Testimonial, Vehicle } from "@/lib/types";

export const TAGS = { fleet: "fleet", content: "content", settings: "settings" } as const;

function unwrap<T>(result: { data: T | null; error: { message: string } | null }, what: string): T {
  if (result.error || !result.data) throw new Error(`Could not load ${what}: ${result.error?.message ?? "no data"}`);
  return result.data;
}

export async function getVehicles(): Promise<Vehicle[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.fleet);
  const result = await publicClient()
    .from("vehicles")
    .select("*, images:vehicle_images(*)")
    .order("sort_order")
    .order("sort_order", { referencedTable: "vehicle_images" });
  return unwrap(result, "vehicles") as Vehicle[];
}

export async function getVehicle(slug: string): Promise<Vehicle | null> {
  return (await getVehicles()).find((v) => v.slug === slug) ?? null;
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.fleet);
  return unwrap(await publicClient().from("categories").select("*").order("sort_order"), "categories") as Category[];
}

export async function getTestimonials(): Promise<Testimonial[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.content);
  return unwrap(await publicClient().from("testimonials").select("*").order("created_at", { ascending: false }).limit(12), "testimonials") as Testimonial[];
}

export async function getFaqs(): Promise<Faq[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.content);
  return unwrap(await publicClient().from("faqs").select("*").order("sort_order"), "questions") as Faq[];
}

export async function getSettings(): Promise<SiteSettings & { whatsapp: string | null }> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.settings);
  const settings = unwrap(await publicClient().from("site_settings").select("*").single(), "settings") as SiteSettings;
  return { ...settings, whatsapp: whatsappNumber(settings.whatsapp_number) ?? whatsappNumber(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER) };
}

/** Vehicles that share a category, closest in price first. */
export function relatedVehicles(vehicle: Vehicle, all: Vehicle[], count = 3): Vehicle[] {
  const shared = (v: Vehicle) => v.categories.filter((c) => vehicle.categories.includes(c)).length;
  const gap = (v: Vehicle) => Math.abs(v.daily_rate - vehicle.daily_rate);
  return all
    .filter((v) => v.id !== vehicle.id)
    .sort((a, b) => shared(b) - shared(a) || gap(a) - gap(b))
    .slice(0, count);
}
