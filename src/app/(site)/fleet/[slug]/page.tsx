import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Gallery } from "@/components/fleet/gallery";
import { RelatedCars } from "@/components/fleet/related";
import { PageTransition } from "@/components/motion/page-transition";
import { SplitHeading } from "@/components/motion/split-heading";
import { JsonLd } from "@/components/site/json-ld";
import { StagePreset } from "@/components/stage/preset";
import { Stage } from "@/components/stage/stage";
import { WhatsAppIcon } from "@/components/site/whatsapp-icon";
import { formatPKR, whatsappLink } from "@/lib/booking";
import { getCategories, getSettings, getVehicle, getVehicles, relatedVehicles } from "@/lib/data";
import { BUSINESS_NAME, SITE_URL } from "@/lib/env";
import { VEHICLE_STATUS_LABEL } from "@/lib/types";
import { cutoutOf, showroomItems } from "@/lib/showroom";
import { vehicleName, vehicleSpecs } from "@/lib/vehicle";
import poster from "@/media/stage-showroom.jpg";

type Props = PageProps<"/fleet/[slug]">;

export async function generateStaticParams() {
  const vehicles = await getVehicles();
  // Cache Components needs at least one entry; an unknown slug renders the 404.
  return vehicles.length ? vehicles.map((v) => ({ slug: v.slug })) : [{ slug: "none" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const vehicle = await getVehicle((await params).slug);
  if (!vehicle) return { title: "Vehicle not found", robots: { index: false } };
  const name = vehicleName(vehicle);
  const title = `Rent a ${name} in Karachi`;
  const description = `${name} for rent in Karachi at ${formatPKR(vehicle.daily_rate)} per day. ${vehicle.description}`.slice(0, 158);
  const images = vehicle.images[0] ? [{ url: vehicle.images[0].url, alt: name }] : undefined;
  return { title, description, alternates: { canonical: `/fleet/${vehicle.slug}` }, openGraph: { title, description, url: `/fleet/${vehicle.slug}`, images }, twitter: { card: "summary_large_image", images } };
}

// Listed vehicles are prerendered. An unknown address shows the not-found page,
// marked noindex: Next.js has already sent a 200 by then (see its loading.md).
export const instant = false;

export default async function VehiclePage({ params }: Props) {
  const { slug } = await params;
  const [vehicle, all, categories, settings] = await Promise.all([getVehicle(slug), getVehicles(), getCategories(), getSettings()]);
  if (!vehicle) notFound();

  const name = vehicleName(vehicle);
  const labels = categories.filter((c) => vehicle.categories.includes(c.slug));
  const specs = [
    { label: "Category", value: labels.map((c) => c.name).join(", ") },
    ...vehicleSpecs(vehicle),
    { label: "Service area", value: "Karachi" },
    { label: "Status", value: VEHICLE_STATUS_LABEL[vehicle.status] },
  ];
  const bookingOpen = vehicle.status !== "maintenance";
  const still = cutoutOf(vehicle)?.src ?? vehicle.images[0]?.url;
  const related = relatedVehicles(vehicle, all);

  return (
    <PageTransition>
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "Car", name, brand: { "@type": "Brand", name: vehicle.make }, ...(vehicle.model && { model: vehicle.model }),
        description: vehicle.description, url: `${SITE_URL}/fleet/${vehicle.slug}`, image: vehicle.images.map((i) => new URL(i.url, SITE_URL).href),
        ...(vehicle.seats && { vehicleSeatingCapacity: vehicle.seats }), ...(vehicle.fuel && { fuelType: vehicle.fuel }), ...(vehicle.transmission && { vehicleTransmission: vehicle.transmission }),
        offers: {
          "@type": "Offer", businessFunction: "http://purl.org/goodrelations/v1#LeaseOut", areaServed: "Karachi",
          seller: { "@type": "AutoRental", name: BUSINESS_NAME },
          priceSpecification: { "@type": "UnitPriceSpecification", price: vehicle.daily_rate, priceCurrency: "PKR", unitCode: "DAY" },
        },
      }} />
      <Stage items={showroomItems([vehicle])} poster={poster}>
        <StagePreset name="car" slug={vehicle.slug} />
        <div className="shell relative flex min-h-svh flex-col justify-between gap-10 pt-24 pb-8 lg:pt-28 lg:pb-12">
          <Link href="/fleet" className="underline-grow inline-flex min-h-11 items-center gap-2 self-start"><ArrowLeft aria-hidden className="size-4" /> All vehicles</Link>
          {/* Shown when the 3D scene can't run. */}
          {still && <div className="relative hidden min-h-56 flex-1 group-data-[stage=still]/stage:block"><Image src={still} alt="" fill sizes="100vw" className="object-contain" /></div>}
          <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
            <div>
              {vehicle.model && <p className="text-lg text-snow/80">{vehicle.make}</p>}
              <SplitHeading as="h1" text={vehicle.model || vehicle.make} className="display-lg" />
              {vehicle.description && <p className="mt-3 max-w-xl text-lg text-alloy">{vehicle.description}</p>}
            </div>
            <aside aria-label="Rate and booking" className="glass p-5 lg:p-7">
              <p className="text-snow/75">Daily rate</p>
              <p className="wide mt-1 text-4xl font-semibold tracking-[-0.03em] tabular-nums lg:text-5xl">{formatPKR(vehicle.daily_rate)}</p>
              {vehicle.status === "on_rent" && <p className="mt-4 text-alloy">This car is on rent at the moment. You can still request it for later dates.</p>}
              {bookingOpen ? (
                <div className="mt-5 grid gap-3">
                  <Link href={`/book?vehicle=${vehicle.slug}`} className="btn btn-solid">Book this vehicle <ArrowRight /></Link>
                  {settings.whatsapp && <a href={whatsappLink(settings.whatsapp, { vehicle: name })} target="_blank" rel="noopener noreferrer" className="btn btn-line"><WhatsAppIcon /> Ask on WhatsApp</a>}
                </div>
              ) : (
                <p className="mt-5 text-alloy">This vehicle is in maintenance and can&apos;t be booked right now.</p>
              )}
              <p className="mt-4 text-sm text-snow/75">Choose your dates next to see the estimated total. Nothing is confirmed until we reply.</p>
            </aside>
          </div>
        </div>
      </Stage>

      <Gallery images={vehicle.images} name={name} />

      <section aria-labelledby="details-title" className="aluminium relative z-10 py-20 text-ink lg:py-28">
        <div className="shell">
          <h2 id="details-title" className="display-lg">The details</h2>
          <dl className="mt-10 lg:mt-14">
            {specs.map((s) => (
              <div key={s.label} className="grid items-baseline gap-x-10 gap-y-1 border-t border-ink/30 py-5 last:border-b sm:grid-cols-[1fr_1.7fr]">
                <dt className="text-ink/75">{s.label}</dt>
                <dd className="text-2xl font-medium tracking-[-0.02em] lg:text-4xl">{s.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 max-w-xl text-ink/80">Photos show the model. Colour, trim and year can differ, so ask us about the exact car when you send your request.</p>
        </div>
      </section>

      <RelatedCars items={showroomItems(related)} />
    </PageTransition>
  );
}
