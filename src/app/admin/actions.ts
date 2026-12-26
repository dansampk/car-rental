"use server";

import { randomUUID } from "node:crypto";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { whatsappNumber } from "@/lib/booking";
import { TAGS } from "@/lib/data";
import { sessionClient } from "@/lib/supabase/server";
import { FUELS, RESERVATION_STATUSES, TRANSMISSIONS, VEHICLE_STATUSES } from "@/lib/types";

export type ActionResult = { ok: boolean; message: string };
const fail = (message: string): ActionResult => ({ ok: false, message });
const done = (message: string): ActionResult => ({ ok: true, message });

const id = z.uuid();
const blankToNull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);
const optionalText = (max: number) => z.preprocess(blankToNull, z.string().trim().max(max).nullable());
const checkbox = z.preprocess((v) => v === "on", z.boolean());
const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

function firstIssue(error: z.ZodError) {
  const issue = error.issues[0];
  return `${String(issue.path[0] ?? "Form").replaceAll("_", " ")}: ${issue.message}`;
}
function dbError(error: { code?: string; message: string }) {
  if (error.code === "23505") return fail("That web address or name is already in use.");
  if (error.code === "23503") return fail(error.message.startsWith("Category") ? "This category is still used by vehicles. Move them first." : "A linked record is missing. Reload and try again.");
  console.error("Admin write failed:", error.message);
  return fail("The change couldn't be saved. Please try again.");
}

// ------------------------------------------------------------------ session

export async function signIn(form: FormData): Promise<ActionResult> {
  const input = z.object({ email: z.email(), password: z.string().min(1).max(200) }).safeParse(Object.fromEntries(form));
  if (!input.success) return fail("Enter your email and password.");
  const supabase = await sessionClient();
  const { error } = await supabase.auth.signInWithPassword(input.data);
  if (error) return fail("That email and password don't match an account.");
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) {
    await supabase.auth.signOut();
    return fail("This account doesn't have admin access.");
  }
  redirect("/admin");
}

export async function signOut() {
  const supabase = await sessionClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

// ------------------------------------------------------------- reservations

export async function setReservationStatus(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const input = z.object({ id, status: z.enum(RESERVATION_STATUSES) }).safeParse(Object.fromEntries(form));
  if (!input.success) return fail("Unknown status.");
  const { data, error } = await supabase.from("reservations").update({ status: input.data.status }).eq("id", input.data.id).select("id");
  if (error) return dbError(error);
  if (!data.length) return fail("This reservation no longer exists.");
  refresh();
  return done("Status saved.");
}

// ----------------------------------------------------------------- vehicles

const Vehicle = z.object({
  make: z.string().trim().min(1, "is required").max(60),
  model: z.string().trim().max(80),
  slug: z.string().trim().max(120),
  daily_rate: z.coerce.number("must be a number").int("must be a whole number").min(1, "must be above zero").max(10_000_000),
  categories: z.array(z.string()).min(1, "choose at least one"),
  status: z.enum(VEHICLE_STATUSES),
  description: z.string().trim().max(1200),
  sort_order: z.coerce.number().int().min(0).max(9999),
  is_published: checkbox,
  is_featured: checkbox,
  seats: z.preprocess(blankToNull, z.coerce.number().int().min(1).max(60).nullable()),
  model_year: z.preprocess(blankToNull, z.coerce.number().int().min(1980).max(2100).nullable()),
  transmission: z.preprocess(blankToNull, z.enum(TRANSMISSIONS).nullable()),
  fuel: z.preprocess(blankToNull, z.enum(FUELS).nullable()),
});

export async function saveVehicle(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const input = Vehicle.safeParse({ ...Object.fromEntries(form), categories: form.getAll("categories") });
  if (!input.success) return fail(firstIssue(input.error));
  const primary = String(form.get("primary_category") ?? "");
  const categories = [...input.data.categories].sort((a, b) => Number(b === primary) - Number(a === primary));
  const slug = slugify(input.data.slug || `${input.data.make} ${input.data.model}`);
  if (!slug) return fail("Enter a web address using letters or numbers.");
  const row = { ...input.data, categories, slug };

  const existing = form.get("id");
  if (existing) {
    const parsed = id.safeParse(existing);
    if (!parsed.success) return fail("Unknown vehicle.");
    const { data, error } = await supabase.from("vehicles").update(row).eq("id", parsed.data).select("id");
    if (error) return dbError(error);
    if (!data.length) return fail("This vehicle no longer exists.");
    updateTag(TAGS.fleet);
    return done("Vehicle saved. The website is up to date.");
  }
  const { data, error } = await supabase.from("vehicles").insert(row).select("id").single();
  if (error) return dbError(error);
  updateTag(TAGS.fleet);
  redirect(`/admin/vehicles/${data.id}?created=1`);
}

export async function quickUpdateVehicle(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const input = z.object({ id, daily_rate: Vehicle.shape.daily_rate, status: Vehicle.shape.status }).safeParse(Object.fromEntries(form));
  if (!input.success) return fail(firstIssue(input.error));
  const { id: vehicleId, ...values } = input.data;
  const { data, error } = await supabase.from("vehicles").update(values).eq("id", vehicleId).select("id");
  if (error) return dbError(error);
  if (!data.length) return fail("This vehicle no longer exists.");
  updateTag(TAGS.fleet);
  return done("Saved.");
}

export async function deleteVehicle(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = id.safeParse(form.get("id"));
  if (!parsed.success) return fail("Unknown vehicle.");
  const { data: images } = await supabase.from("vehicle_images").select("storage_path").eq("vehicle_id", parsed.data);
  const { error } = await supabase.from("vehicles").delete().eq("id", parsed.data);
  if (error) return dbError(error);
  const paths = (images ?? []).map((i) => i.storage_path).filter((p): p is string => Boolean(p));
  if (paths.length) await supabase.storage.from("vehicle-images").remove(paths);
  updateTag(TAGS.fleet);
  redirect("/admin/vehicles");
}

// ------------------------------------------------------------------- images

const EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };
const MAX_BYTES = 8 * 1024 * 1024;

/** Checks the file's own signature, since the browser-supplied type can't be trusted. */
async function sniff(file: File) {
  const b = Buffer.from(await file.slice(0, 16).arrayBuffer());
  if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return "image/png";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  if (b.toString("latin1", 4, 12) === "ftypavif") return "image/avif";
  return null;
}

export async function uploadImage(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const vehicleId = id.safeParse(form.get("vehicle_id"));
  const file = form.get("file");
  if (!vehicleId.success || !(file instanceof File) || !file.size) return fail("Choose a photo to upload.");
  if (file.size > MAX_BYTES) return fail("Photos can be up to 8 MB.");
  const type = await sniff(file);
  if (!type) return fail("Use a JPEG, PNG, WebP or AVIF photo.");

  const path = `${vehicleId.data}/${randomUUID()}.${EXTENSIONS[type]}`;
  const bucket = supabase.storage.from("vehicle-images");
  const { error: uploadError } = await bucket.upload(path, await file.arrayBuffer(), { contentType: type, cacheControl: "31536000" });
  if (uploadError) {
    console.error("Upload failed:", uploadError.message);
    return fail("The photo couldn't be uploaded. Please try again.");
  }
  const { data: last } = await supabase.from("vehicle_images").select("sort_order").eq("vehicle_id", vehicleId.data).order("sort_order", { ascending: false }).limit(1).maybeSingle();
  const { error } = await supabase.from("vehicle_images").insert({
    vehicle_id: vehicleId.data, url: bucket.getPublicUrl(path).data.publicUrl, storage_path: path,
    alt: String(form.get("alt") ?? "").trim().slice(0, 160), sort_order: (last?.sort_order ?? -1) + 1,
  });
  if (error) {
    await bucket.remove([path]);
    return dbError(error);
  }
  updateTag(TAGS.fleet);
  return done("Photo added.");
}

export async function makeCover(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const input = z.object({ id, vehicle_id: id }).safeParse(Object.fromEntries(form));
  if (!input.success) return fail("Unknown photo.");
  const { data: first } = await supabase.from("vehicle_images").select("sort_order").eq("vehicle_id", input.data.vehicle_id).order("sort_order").limit(1).maybeSingle();
  const { error } = await supabase.from("vehicle_images").update({ sort_order: (first?.sort_order ?? 0) - 1 }).eq("id", input.data.id);
  if (error) return dbError(error);
  updateTag(TAGS.fleet);
  return done("Cover photo changed.");
}

export async function deleteImage(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = id.safeParse(form.get("id"));
  if (!parsed.success) return fail("Unknown photo.");
  const { data, error } = await supabase.from("vehicle_images").delete().eq("id", parsed.data).select("storage_path");
  if (error) return dbError(error);
  const path = data[0]?.storage_path;
  if (path) await supabase.storage.from("vehicle-images").remove([path]);
  updateTag(TAGS.fleet);
  return done("Photo removed.");
}

// --------------------------------------------------------------- categories

export async function saveCategory(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const input = z.object({ slug: z.string().max(60), name: z.string().trim().min(1, "is required").max(60), sort_order: z.coerce.number().int().min(0).max(999) }).safeParse(Object.fromEntries(form));
  if (!input.success) return fail(firstIssue(input.error));
  const { slug, ...values } = input.data;
  const { error } = slug
    ? await supabase.from("categories").update(values).eq("slug", slug)
    : await supabase.from("categories").insert({ ...values, slug: slugify(values.name) });
  if (error) return dbError(error);
  updateTag(TAGS.fleet);
  return done("Category saved.");
}

export async function deleteCategory(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("categories").delete().eq("slug", String(form.get("slug")));
  if (error) return dbError(error);
  updateTag(TAGS.fleet);
  return done("Category deleted.");
}

// ------------------------------------------------------- reviews & questions

const CONTENT = {
  testimonials: z.object({ author: z.string().trim().min(1, "is required").max(80), quote: z.string().trim().min(1, "is required").max(800), source: optionalText(80), is_published: checkbox }),
  faqs: z.object({ question: z.string().trim().min(1, "is required").max(200), answer: z.string().trim().min(1, "is required").max(1500), sort_order: z.coerce.number().int().min(0).max(999), is_published: checkbox }),
};
const contentTable = z.enum(["testimonials", "faqs"]);

export async function saveContent(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const table = contentTable.safeParse(form.get("table"));
  if (!table.success) return fail("Unknown content type.");
  const raw = Object.fromEntries(form);
  const input = CONTENT[table.data].safeParse({ is_published: undefined, ...raw });
  if (!input.success) return fail(firstIssue(input.error));
  const row: Record<string, unknown> = input.data;
  const { error } = raw.id
    ? await supabase.from(table.data).update(row).eq("id", String(raw.id))
    : await supabase.from(table.data).insert(row);
  if (error) return dbError(error);
  updateTag(TAGS.content);
  return done("Saved.");
}

export async function deleteContent(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const table = contentTable.safeParse(form.get("table"));
  if (!table.success) return fail("Unknown content type.");
  const { error } = await supabase.from(table.data).delete().eq("id", String(form.get("id")));
  if (error) return dbError(error);
  updateTag(TAGS.content);
  return done("Deleted.");
}

// ----------------------------------------------------------------- settings

const link = z.preprocess(blankToNull, z.url({ protocol: /^https$/, error: "must start with https://" }).max(300).nullable());
const Settings = z.object({
  whatsapp_number: optionalText(30), phone: optionalText(30), address: optionalText(200),
  email: z.preprocess(blankToNull, z.email("isn't valid").nullable()),
  facebook_url: link, instagram_url: link, tiktok_url: link,
});

export async function saveSettings(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const input = Settings.safeParse(Object.fromEntries(form));
  if (!input.success) return fail(firstIssue(input.error));
  const whatsapp = whatsappNumber(input.data.whatsapp_number);
  if (input.data.whatsapp_number && !whatsapp) return fail("WhatsApp number: use the full number with country code, for example 92 followed by 10 digits.");
  const { data, error } = await supabase.from("site_settings").update({ ...input.data, whatsapp_number: whatsapp }).eq("id", true).select("id");
  if (error) return dbError(error);
  if (!data.length) return fail("Settings row is missing. Run the database migrations.");
  updateTag(TAGS.settings);
  return done("Settings saved. The website is up to date.");
}
