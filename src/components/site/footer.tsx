import { cacheLife } from "next/cache";
import Link from "next/link";
import { whatsappLink } from "@/lib/booking";
import { getCategories, getSettings, getVehicles } from "@/lib/data";
import { ProximityName } from "./proximity-name";
import { Wordmark } from "./wordmark";

const link = "underline-grow inline-block text-alloy hover:text-snow";

export async function Footer() {
  "use cache";
  cacheLife("hours");
  const [all, vehicles, s] = await Promise.all([getCategories(), getVehicles(), getSettings()]);
  const categories = all.filter((c) => vehicles.some((v) => v.categories.includes(c.slug)));
  const socials = [
    ["Facebook", s.facebook_url],
    ["Instagram", s.instagram_url],
    ["TikTok", s.tiktok_url],
  ].filter((x): x is [string, string] => Boolean(x[1]));

  return (
    <footer className="border-t border-white/10 bg-ink pt-16">
      <div className="shell grid gap-12 pb-16 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.3fr]">
        <div>
          <Wordmark />
          <p className="mt-5 max-w-xs text-fog">Browse the fleet, choose your dates and send us a request.</p>
        </div>
        <nav aria-label="Footer">
          <h2 className="mb-4 font-semibold">Explore</h2>
          <ul className="space-y-2.5">
            <li><Link className={link} href="/fleet">Our fleet</Link></li>
            <li><Link className={link} href="/book">Book your ride</Link></li>
            <li><Link className={link} href="/#how-it-works">How it works</Link></li>
            <li><Link className={link} href="/#faq">Questions</Link></li>
          </ul>
        </nav>
        <nav aria-label="Fleet categories">
          <h2 className="mb-4 font-semibold">Fleet</h2>
          <ul className="space-y-2.5">
            {categories.map((c) => <li key={c.slug}><Link className={link} href={`/fleet?category=${c.slug}`}>{c.name}</Link></li>)}
          </ul>
        </nav>
        <div>
          <h2 className="mb-4 font-semibold">Contact</h2>
          <ul className="space-y-2.5 text-alloy">
            <li>{s.address || "Karachi, Pakistan"}</li>
            {s.phone && <li><a className={link} href={`tel:${s.phone.replace(/[^\d+]/g, "")}`}>{s.phone}</a></li>}
            {s.email && <li><a className={link} href={`mailto:${s.email}`}>{s.email}</a></li>}
            {s.whatsapp && <li><a className={link} href={whatsappLink(s.whatsapp)} target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a></li>}
            {socials.map(([name, url]) => <li key={name}><a className={link} href={url} target="_blank" rel="noopener noreferrer">{name}</a></li>)}
          </ul>
        </div>
      </div>
      <div className="shell flex flex-wrap justify-between gap-x-8 gap-y-2 border-t border-white/10 py-6 text-sm text-fog">
        <p>© {new Date().getFullYear()} Sufyan Car Rental. All rates in Pakistani rupees, per day.</p>
        <Link href="/photo-credits" className="underline-grow">Photo credits</Link>
      </div>
      <div className="shell overflow-hidden"><ProximityName /></div>
    </footer>
  );
}
