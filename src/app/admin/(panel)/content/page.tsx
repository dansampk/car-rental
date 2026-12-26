import type { Metadata } from "next";
import { deleteContent, saveContent } from "@/app/admin/actions";
import { AdminForm } from "@/components/admin/admin-form";
import { requireAdmin } from "@/lib/auth";
import type { Faq, Testimonial } from "@/lib/types";

// Every admin request is checked against the database, so nothing here is prerendered.
export const instant = false;

export const metadata: Metadata = { title: "Reviews and FAQ" };

const Published = ({ on }: { on: boolean }) => <label className="flex min-h-10 cursor-pointer items-center gap-2.5"><input type="checkbox" name="is_published" defaultChecked={on} className="size-4.5 accent-signal" />Show on website</label>;
const Remove = ({ table, id }: { table: string; id: string }) => (
  <AdminForm action={deleteContent} submit="Delete" confirm="Delete this entry?" submitClass="min-h-10 text-danger underline underline-offset-4" footer="mt-1"><input type="hidden" name="table" value={table} /><input type="hidden" name="id" value={id} /></AdminForm>
);

function ReviewFields({ t }: { t?: Testimonial }) {
  return (
    <>
      <input type="hidden" name="table" value="testimonials" />{t && <input type="hidden" name="id" value={t.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <input name="author" required maxLength={80} defaultValue={t?.author} placeholder="Customer name" aria-label="Customer name" className="field" />
        <input name="source" maxLength={80} defaultValue={t?.source ?? ""} placeholder="Where it was posted (optional)" aria-label="Source" className="field" />
      </div>
      <textarea name="quote" required maxLength={800} defaultValue={t?.quote} placeholder="The review, in the customer's own words" aria-label="Review" className="field min-h-24" />
      <Published on={t?.is_published ?? false} />
    </>
  );
}
function FaqFields({ f, position }: { f?: Faq; position: number }) {
  return (
    <>
      <input type="hidden" name="table" value="faqs" />{f && <input type="hidden" name="id" value={f.id} />}
      <div className="grid gap-3 sm:grid-cols-[1fr_6rem]">
        <input name="question" required maxLength={200} defaultValue={f?.question} placeholder="Question" aria-label="Question" className="field" />
        <input name="sort_order" type="number" min={0} required defaultValue={f?.sort_order ?? position} aria-label="Position" className="field" />
      </div>
      <textarea name="answer" required maxLength={1500} defaultValue={f?.answer} placeholder="Answer" aria-label="Answer" className="field min-h-24" />
      <Published on={f?.is_published ?? true} />
    </>
  );
}

export default async function ContentPage() {
  const { supabase } = await requireAdmin();
  const [reviews, faqs] = await Promise.all([
    supabase.from("testimonials").select("*").order("created_at", { ascending: false }),
    supabase.from("faqs").select("*").order("sort_order"),
  ]);
  if (reviews.error || faqs.error) throw new Error((reviews.error ?? faqs.error)!.message);
  return (
    <div className="grid gap-16 xl:grid-cols-2">
      <section>
        <h1 className="display-md">Customer reviews</h1>
        <p className="mt-2 mb-6 text-fog">Add genuine reviews only. The section stays off the website until one is published.</p>
        <AdminForm action={saveContent} submit="Add review" resetOnSuccess footer="mt-3" className="space-y-3 pb-8"><ReviewFields /></AdminForm>
        {(reviews.data as Testimonial[]).map((t) => (
          <div key={t.id} className="border-t border-white/12 py-6">
            <AdminForm action={saveContent} submit="Save" submitClass="btn btn-line" footer="mt-3" className="space-y-3"><ReviewFields t={t} /></AdminForm>
            <Remove table="testimonials" id={t.id} />
          </div>
        ))}
      </section>
      <section>
        <h2 className="display-md">Questions and answers</h2>
        <p className="mt-2 mb-6 text-fog">Add your own rules on documents, deposits, drivers and payment here.</p>
        <AdminForm key={faqs.data.length} action={saveContent} submit="Add question" resetOnSuccess footer="mt-3" className="space-y-3 pb-8"><FaqFields position={(faqs.data.length + 1) * 10} /></AdminForm>
        {(faqs.data as Faq[]).map((f) => (
          <div key={f.id} className="border-t border-white/12 py-6">
            <AdminForm action={saveContent} submit="Save" submitClass="btn btn-line" footer="mt-3" className="space-y-3"><FaqFields f={f} position={0} /></AdminForm>
            <Remove table="faqs" id={f.id} />
          </div>
        ))}
      </section>
    </div>
  );
}
