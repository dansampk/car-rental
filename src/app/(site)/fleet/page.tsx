import type { Metadata } from "next";
import { Suspense } from "react";
import { FleetBrowser, FleetFallback } from "@/components/fleet/fleet-browser";
import { PageTransition } from "@/components/motion/page-transition";
import { StagePreset } from "@/components/stage/preset";
import { getCategories, getVehicles } from "@/lib/data";
import { showroomItems } from "@/lib/showroom";

export const metadata: Metadata = {
  title: "Our fleet and daily rates",
  description: "Every vehicle we rent in Karachi with its daily rate in PKR: luxury saloons, SUVs, sedans, economy cars and pickup trucks.",
  alternates: { canonical: "/fleet" },
};

export default async function FleetPage() {
  const [vehicles, categories] = await Promise.all([getVehicles(), getCategories()]);
  const items = showroomItems(vehicles);
  return (
    <PageTransition>
      <StagePreset name="fleet" />
      {items.length > 0 ? (
        <Suspense fallback={<FleetFallback items={items} categories={categories} />}>
          <FleetBrowser items={items} categories={categories} />
        </Suspense>
      ) : (
        <div className="shell pt-32 pb-28 lg:pt-44">
          <h1 className="display-xl">Our fleet</h1>
          <p className="mt-6 max-w-xl text-lg text-fog">No vehicles are listed at the moment. Please check back soon.</p>
        </div>
      )}
    </PageTransition>
  );
}
