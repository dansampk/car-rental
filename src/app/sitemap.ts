import type { MetadataRoute } from "next";
import { getVehicles } from "@/lib/data";
import { SITE_URL } from "@/lib/env";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const vehicles = await getVehicles();
  return [
    { url: SITE_URL, priority: 1 },
    { url: `${SITE_URL}/fleet`, priority: 0.9 },
    { url: `${SITE_URL}/book`, priority: 0.8 },
    ...vehicles.map((v) => ({ url: `${SITE_URL}/fleet/${v.slug}`, priority: 0.7, images: v.images.map((i) => new URL(i.url, SITE_URL).href) })),
  ];
}
