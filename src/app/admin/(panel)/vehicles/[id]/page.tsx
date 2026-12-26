import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteImage, deleteVehicle, makeCover, saveVehicle, uploadImage } from "@/app/admin/actions";
import { AdminForm } from "@/components/admin/admin-form";
import { requireAdmin } from "@/lib/auth";
import { FUELS, TRANSMISSIONS, VEHICLE_STATUSES, VEHICLE_STATUS_LABEL, type Category, type Vehicle } from "@/lib/types";
import { vehicleName } from "@/lib/vehicle";

// Every admin request is checked against the database, so nothing here is prerendered.
export const instant = false;

export const metadata: Metadata = { title: "Edit vehicle" };
const UUID = /^[0-9a-f-]{36}$/i;

/** Edits a vehicle, or adds one when the id is `new`. */
export default async function VehicleEditor({ params, searchParams }: PageProps<"/admin/vehicles/[id]">) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  const { created } = await searchParams;
  if (id !== "new" && !UUID.test(id)) notFound();
  const [{ data: categories }, { data }] = await Promise.all([
    supabase.from("categories").select("*").order("sort_order"),
    id === "new" ? { data: null } : supabase.from("vehicles").select("*, images:vehicle_images(*)").eq("id", id).order("sort_order", { referencedTable: "vehicle_images" }).maybeSingle(),
  ]);
  if (id !== "new" && !data) notFound();
  const v = data as Vehicle | null;
  const cats = (categories ?? []) as Category[];

  return (
    <>
      <Link href="/admin/vehicles" className="underline-grow text-fog">All vehicles</Link>
      <h1 className="display-md mt-3 mb-8">{v ? vehicleName(v) : "Add a vehicle"}</h1>
      {created && <p className="mb-8 rounded-edge border border-signal/60 p-4">Vehicle added. Upload its photos below.</p>}
      <div className="grid gap-14 xl:grid-cols-[1.4fr_1fr]">
        <AdminForm action={saveVehicle} submit={v ? "Save vehicle" : "Add vehicle"}>
          {v && <input type="hidden" name="id" value={v.id} />}
          <div className="grid gap-5 sm:grid-cols-2">
            <div><label className="label" htmlFor="make">Manufacturer</label><input id="make" name="make" required maxLength={60} defaultValue={v?.make} className="field" /></div>
            <div><label className="label" htmlFor="model">Model</label><input id="model" name="model" maxLength={80} defaultValue={v?.model} className="field" /></div>
            <div><label className="label" htmlFor="daily_rate">Daily rate (PKR)</label><input id="daily_rate" name="daily_rate" type="number" min={1} step={1} required defaultValue={v?.daily_rate} className="field" /></div>
            <div><label className="label" htmlFor="status">Availability</label><select id="status" name="status" defaultValue={v?.status ?? "available"} className="field">{VEHICLE_STATUSES.map((s) => <option key={s} value={s}>{VEHICLE_STATUS_LABEL[s]}</option>)}</select></div>
            <fieldset className="sm:col-span-2">
              <legend className="label">Categories</legend>
              <div className="flex flex-wrap gap-x-6 gap-y-2">{cats.map((c) => <label key={c.slug} className="flex min-h-10 cursor-pointer items-center gap-2.5"><input type="checkbox" name="categories" value={c.slug} defaultChecked={v?.categories.includes(c.slug)} className="size-4.5 accent-signal" />{c.name}</label>)}</div>
            </fieldset>
            <div><label className="label" htmlFor="primary">Main category, shown on cards</label><select id="primary" name="primary_category" defaultValue={v?.categories[0]} className="field">{cats.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></div>
            <div><label className="label" htmlFor="slug">Web address (blank to generate)</label><input id="slug" name="slug" maxLength={120} defaultValue={v?.slug} className="field" /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="description">Description</label><textarea id="description" name="description" maxLength={1200} defaultValue={v?.description} className="field min-h-32" /></div>
            <p className="text-sm text-fog sm:col-span-2">Leave a specification blank until you&apos;ve checked it. Blank ones don&apos;t appear on the website.</p>
            <div><label className="label" htmlFor="seats">Seats</label><input id="seats" name="seats" type="number" min={1} max={60} defaultValue={v?.seats ?? ""} className="field" /></div>
            <div><label className="label" htmlFor="model_year">Model year</label><input id="model_year" name="model_year" type="number" min={1980} max={2100} defaultValue={v?.model_year ?? ""} className="field" /></div>
            <div><label className="label" htmlFor="transmission">Transmission</label><select id="transmission" name="transmission" defaultValue={v?.transmission ?? ""} className="field"><option value="">Not checked</option>{TRANSMISSIONS.map((t) => <option key={t}>{t}</option>)}</select></div>
            <div><label className="label" htmlFor="fuel">Fuel</label><select id="fuel" name="fuel" defaultValue={v?.fuel ?? ""} className="field"><option value="">Not checked</option>{FUELS.map((t) => <option key={t}>{t}</option>)}</select></div>
            <div><label className="label" htmlFor="sort_order">Position in list</label><input id="sort_order" name="sort_order" type="number" min={0} required defaultValue={v?.sort_order ?? 100} className="field" /></div>
            <div className="flex flex-col justify-end gap-1">
              <label className="flex min-h-9 cursor-pointer items-center gap-2.5"><input type="checkbox" name="is_published" defaultChecked={v?.is_published ?? true} className="size-4.5 accent-signal" />Show on website</label>
              <label className="flex min-h-9 cursor-pointer items-center gap-2.5"><input type="checkbox" name="is_featured" defaultChecked={v?.is_featured} className="size-4.5 accent-signal" />Feature on homepage</label>
            </div>
          </div>
        </AdminForm>

        {v && (
          <div>
            <h2 className="mb-4 text-lg font-semibold">Photos</h2>
            <ul className="grid grid-cols-2 gap-4">
              {v.images.map((img, i) => (
                <li key={img.id}>
                  <div className="relative aspect-video overflow-hidden rounded-edge bg-graphite"><Image src={img.url} alt={img.alt} fill sizes="20rem" className="object-cover" /></div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4">
                    {i === 0 ? <span className="py-2 text-sm text-fog">Cover photo</span> : (
                      <AdminForm action={makeCover} submit="Make cover" submitClass="min-h-10 text-sm underline underline-offset-4" footer="mt-0"><input type="hidden" name="id" value={img.id} /><input type="hidden" name="vehicle_id" value={v.id} /></AdminForm>
                    )}
                    <AdminForm action={deleteImage} submit="Remove" confirm="Remove this photo?" submitClass="min-h-10 text-sm text-danger underline underline-offset-4" footer="mt-0"><input type="hidden" name="id" value={img.id} /></AdminForm>
                  </div>
                </li>
              ))}
            </ul>
            <AdminForm action={uploadImage} submit="Upload photo" submitClass="btn btn-line" resetOnSuccess className="mt-8 space-y-4 border-t border-white/12 pt-6">
              <input type="hidden" name="vehicle_id" value={v.id} />
              <div><label className="label" htmlFor="file">Photo (JPEG, PNG, WebP or AVIF, up to 8 MB)</label><input id="file" name="file" type="file" required accept="image/jpeg,image/png,image/webp,image/avif" className="field" /></div>
              <div><label className="label" htmlFor="alt">What the photo shows</label><input id="alt" name="alt" maxLength={160} placeholder={`${vehicleName(v)}, front view`} className="field" /></div>
            </AdminForm>
            <AdminForm action={deleteVehicle} submit="Delete vehicle" confirm={`Delete ${vehicleName(v)} and its photos? This can't be undone.`} submitClass="btn border border-danger/60 text-danger" className="mt-12 border-t border-white/12 pt-6">
              <input type="hidden" name="id" value={v.id} />
              <p className="text-sm text-fog">To take a car off the website for a while, untick “Show on website” instead. Past reservations keep the vehicle&apos;s name.</p>
            </AdminForm>
          </div>
        )}
      </div>
    </>
  );
}
