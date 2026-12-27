import type { Metadata } from "next";
import { PageTransition } from "@/components/motion/page-transition";
import { getVehicles } from "@/lib/data";
import { vehicleName } from "@/lib/vehicle";
import siteCredits from "@/media/credits.json";

const LICENCES: Record<string, string> = {
  "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
  "CC BY 2.0": "https://creativecommons.org/licenses/by/2.0/",
  "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
  CC0: "https://creativecommons.org/publicdomain/zero/1.0/",
};

export const metadata: Metadata = { title: "Photo credits", alternates: { canonical: "/photo-credits" } };

export default async function CreditsPage() {
  const vehicles = await getVehicles();
  const rows = [
    ...siteCredits.map((c) => ({ ...c, key: c.source_url + c.subject })),
    ...vehicles.flatMap((v) => v.images.filter((i) => i.credit).map((i) => ({ key: i.id, subject: vehicleName(v), credit: i.credit, license: i.license, source_url: i.source_url }))),
  ];
  return (
    <PageTransition>
      <div className="shell pt-32 pb-28 lg:pt-44">
        <h1 className="display-lg">Photo credits</h1>
        <p className="mt-5 mb-10 max-w-2xl text-fog">These photographs are used under the licences listed. We cropped them, adjusted their colour and obscured number plates, and cut some cars out of their backgrounds for the showroom. Adapted versions are shared under the same licence as the original.</p>
        <section aria-labelledby="model-title" className="mb-12 max-w-2xl">
          <h2 id="model-title" className="text-xl font-semibold">The 3D car</h2>
          <p className="mt-2 text-fog">The dark SUV on the homepage is a design concept and not one of our rental cars. It is based on <a href="https://sketchfab.com/3d-models/asian-aesthet-luxury-suv-a1fedd42da054a4aa858885e6dbcce3a" target="_blank" rel="noopener noreferrer" className="text-alloy underline underline-offset-4">Asian Aesthet Luxury SUV</a> by <a href="https://sketchfab.com/ming_he" target="_blank" rel="noopener noreferrer" className="text-alloy underline underline-offset-4">ming_he</a>, used under <a href={LICENCES["CC BY 4.0"]} target="_blank" rel="license noopener noreferrer" className="text-alloy underline underline-offset-4">CC BY 4.0</a>. We simplified the model, removed its floor and lettering, and gave it new materials.</p>
        </section>
        <h2 className="mb-4 text-xl font-semibold">Photographs</h2>
        <ul>
          {rows.map((r) => (
            <li key={r.key} className="grid gap-x-6 border-t border-white/12 py-3 sm:grid-cols-[1.2fr_1.6fr_1fr]">
              <span>{r.subject}</span>
              <span className="wrap-anywhere"><a href={r.source_url ?? undefined} target="_blank" rel="noopener noreferrer" className="text-alloy underline underline-offset-4">Photo by {r.credit}</a></span>
              <a href={LICENCES[r.license ?? ""]} target="_blank" rel="license noopener noreferrer" className="text-fog underline underline-offset-4">{r.license}</a>
            </li>
          ))}
        </ul>
      </div>
    </PageTransition>
  );
}
