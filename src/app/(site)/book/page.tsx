import type { Metadata } from "next";
import { Suspense } from "react";
import { bookable } from "@/components/booking/bookable";
import { BookingFromUrl } from "@/components/booking/booking-from-url";
import { PageTransition } from "@/components/motion/page-transition";
import { SplitHeading } from "@/components/motion/split-heading";
import { StagePreset } from "@/components/stage/preset";
import { Stage } from "@/components/stage/stage";
import { getCategories, getSettings, getVehicles } from "@/lib/data";
import { showroomItems } from "@/lib/showroom";
import poster from "@/media/stage-showroom.jpg";

export const metadata: Metadata = {
  title: "Book your ride",
  description: "Choose your dates and vehicle, see an estimated total in PKR and send a booking request to Sufyan Car Rental in Karachi.",
  alternates: { canonical: "/book" },
};

export default async function BookPage() {
  const [vehicles, categories, settings] = await Promise.all([getVehicles(), getCategories(), getSettings()]);
  const items = showroomItems(vehicles);
  return (
    <PageTransition>
      <Stage items={items} poster={poster}>
        <StagePreset name="book" />
        <div className="shell pt-28 pb-28 lg:pt-32">
          <SplitHeading as="h1" text="Book your ride" className="display-lg" />
          <p className="mt-3 max-w-md text-lg text-alloy">Tell us when, where and what you&apos;d like to drive. We&apos;ll reply to confirm.</p>
          <div className="mt-[34svh] lg:mt-[36svh]">
            <Suspense fallback={<div className="min-h-[60rem]" />}>
              <BookingFromUrl vehicles={bookable(items)} categories={categories} whatsapp={settings.whatsapp} />
            </Suspense>
          </div>
        </div>
      </Stage>
    </PageTransition>
  );
}
