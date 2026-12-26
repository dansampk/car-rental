import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { quickUpdateVehicle } from "@/app/admin/actions";
import { AdminForm } from "@/components/admin/admin-form";
import { requireAdmin } from "@/lib/auth";
import { VEHICLE_STATUSES, VEHICLE_STATUS_LABEL, type Vehicle } from "@/lib/types";
import { vehicleName } from "@/lib/vehicle";

// Every admin request is checked against the database, so nothing here is prerendered.
export const instant = false;

export const metadata: Metadata = { title: "Vehicles" };

export default async function VehiclesPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("vehicles").select("*, images:vehicle_images(*)").order("sort_order").order("sort_order", { referencedTable: "vehicle_images" });
  if (error) throw new Error(error.message);
  const vehicles = data as Vehicle[];
  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="display-md">Vehicles</h1>
        <Link href="/admin/vehicles/new" className="btn btn-solid">Add vehicle</Link>
      </div>
      {vehicles.length === 0 && <p className="text-fog">No vehicles yet. Add your first one.</p>}
      <ul>
        {vehicles.map((v) => (
          <li key={v.id} className="grid items-center gap-x-6 gap-y-4 border-t border-white/12 py-4 md:grid-cols-[7rem_1fr_minmax(0,28rem)]">
            <div className="relative aspect-video w-28 overflow-hidden rounded-edge bg-graphite">{v.images[0] && <Image src={v.images[0].url} alt="" fill sizes="7rem" className="object-cover" />}</div>
            <div>
              <Link href={`/admin/vehicles/${v.id}`} className="font-semibold underline-offset-4 hover:underline">{vehicleName(v)}</Link>
              <p className="text-sm text-fog">{[v.categories.join(", "), !v.is_published && "hidden from website", v.is_featured && "featured"].filter(Boolean).join(", ")}</p>
            </div>
            <AdminForm key={`${v.daily_rate}-${v.status}`} action={quickUpdateVehicle} submit="Save" submitClass="btn btn-line min-h-11 py-2" footer="mt-0" className="flex flex-wrap items-center gap-3">
              <input type="hidden" name="id" value={v.id} />
              <input name="daily_rate" type="number" min={1} step={1} required defaultValue={v.daily_rate} aria-label={`Daily rate for ${vehicleName(v)} in PKR`} className="field min-h-11 w-28 py-2 tabular-nums" />
              <select name="status" defaultValue={v.status} aria-label={`Status of ${vehicleName(v)}`} className="field min-h-11 w-40 py-2">{VEHICLE_STATUSES.map((s) => <option key={s} value={s}>{VEHICLE_STATUS_LABEL[s]}</option>)}</select>
            </AdminForm>
          </li>
        ))}
      </ul>
    </>
  );
}
