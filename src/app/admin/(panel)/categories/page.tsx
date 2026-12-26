import type { Metadata } from "next";
import { deleteCategory, saveCategory } from "@/app/admin/actions";
import { AdminForm } from "@/components/admin/admin-form";
import { requireAdmin } from "@/lib/auth";
import type { Category } from "@/lib/types";

// Every admin request is checked against the database, so nothing here is prerendered.
export const instant = false;

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("categories").select("*").order("sort_order");
  if (error) throw new Error(error.message);
  const fields = (c?: Category) => (
    <>
      <input type="hidden" name="slug" value={c?.slug ?? ""} />
      <input name="name" required maxLength={60} defaultValue={c?.name} aria-label="Category name" placeholder="New category" className="field w-56" />
      <input name="sort_order" type="number" min={0} required defaultValue={c?.sort_order ?? (data.length + 1) * 10} aria-label="Position" className="field w-24" />
    </>
  );
  return (
    <>
      <h1 className="display-md">Categories</h1>
      <p className="mt-2 mb-8 text-fog">Shown as filters on the website, in order of position. A category appears once a vehicle uses it.</p>
      <ul>
        {(data as Category[]).map((c) => (
          <li key={c.slug} className="flex flex-wrap items-center gap-4 border-t border-white/12 py-4">
            <AdminForm action={saveCategory} submit="Save" submitClass="btn btn-line" footer="mt-0" className="flex flex-wrap items-center gap-3">{fields(c)}</AdminForm>
            <AdminForm action={deleteCategory} submit="Delete" confirm={`Delete the ${c.name} category?`} submitClass="min-h-10 text-danger underline underline-offset-4" footer="mt-0"><input type="hidden" name="slug" value={c.slug} /></AdminForm>
          </li>
        ))}
      </ul>
      <AdminForm key={data.length} action={saveCategory} submit="Add category" resetOnSuccess footer="mt-0" className="flex flex-wrap items-center gap-3 border-t border-white/12 pt-6">{fields()}</AdminForm>
    </>
  );
}
