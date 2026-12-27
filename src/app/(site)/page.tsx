import type { Metadata } from "next";
import { BookingForm } from "@/components/booking/booking-form";
import { bookable } from "@/components/booking/bookable";
import { Director } from "@/components/home/director";
import { HomeShowroom } from "@/components/home/home-showroom";
import { NameMarquee } from "@/components/home/marquee";
import { SceneProgress } from "@/components/home/progress";
import { Reasons } from "@/components/home/reasons";
import { Route } from "@/components/home/route";
import { Arrival, Machine, Road } from "@/components/home/story";
import { PageTransition } from "@/components/motion/page-transition";
import { SplitHeading } from "@/components/motion/split-heading";
import { Faq } from "@/components/site/faq";
import { FinalCta } from "@/components/site/final-cta";
import { JsonLd } from "@/components/site/json-ld";
import { Testimonials } from "@/components/site/testimonials";
import { Stage } from "@/components/stage/stage";
import { getCategories, getFaqs, getSettings, getTestimonials, getVehicles } from "@/lib/data";
import { BUSINESS_NAME, SITE_URL } from "@/lib/env";
import { showroomItems } from "@/lib/showroom";
import poster from "@/media/stage-arrival.jpg";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const [vehicles, categories, settings, testimonials, faqs] = await Promise.all([getVehicles(), getCategories(), getSettings(), getTestimonials(), getFaqs()]);
  const items = showroomItems(vehicles);
  const used = categories.filter((c) => items.some((i) => i.categories.includes(c.slug)));
  return (
    <PageTransition>
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "AutoRental", name: BUSINESS_NAME, url: SITE_URL, image: `${SITE_URL}/opengraph-image.jpg`,
        areaServed: { "@type": "City", name: "Karachi" }, currenciesAccepted: "PKR",
        address: { "@type": "PostalAddress", ...(settings.address && { streetAddress: settings.address }), addressLocality: "Karachi", addressCountry: "PK" },
        ...(settings.phone && { telephone: settings.phone }), ...(settings.email && { email: settings.email }),
        sameAs: [settings.facebook_url, settings.instagram_url, settings.tiktok_url].filter(Boolean),
      }} />
      <SceneProgress />
      <Stage items={items} car poster={poster}>
        <Director>
          <Arrival items={items} categories={used} />
          {items.length > 0 && <Machine items={items} />}
          {items.length === 0 && ["lamp", "wheel", "tail"].map((b) => <div key={b} data-beat={b} className="h-svh" />)}
          <Road />
          <HomeShowroom items={items} categories={used} />
          <section id="booking" data-beat="booking" className="scroll-mt-[-38svh] pt-[62svh] pb-24 group-data-[stage=still]/stage:scroll-mt-0 group-data-[stage=still]/stage:bg-coal group-data-[stage=still]/stage:pt-32 lg:pb-32">
            <div className="shell">
            <SplitHeading text="Plan your drive" className="display-lg mb-8 lg:mb-10" />
            <BookingForm mode="start" vehicles={bookable(items)} categories={used} whatsapp={settings.whatsapp} />
            </div>
          </section>
        </Director>
      </Stage>
      <NameMarquee items={items} />
      {items.length > 0 && <Reasons facts={[{ value: items.length, label: "vehicles to choose from" }, { value: used.length, label: "categories, economy to luxury" }, { value: Math.min(...items.map((i) => i.rate)), label: "PKR per day, our lowest rate" }]} />}
      <Route />
      <Testimonials items={testimonials} />
      <Faq items={faqs} />
      <FinalCta />
    </PageTransition>
  );
}
