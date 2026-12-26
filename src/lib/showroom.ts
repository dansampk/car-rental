import cutouts from "@/media/cutouts.json";
import type { Vehicle } from "@/lib/types";
import { vehicleName } from "@/lib/vehicle";

const CUTOUTS = cutouts as Record<string, { width: number; height: number }>;

/** Backdrop light and floor colour for each car, chosen to sit against its paint. */
const TONES: Record<string, [string, string]> = {
  "toyota-land-cruiser-lc300": ["#8f6d4b", "#1d1713"],
  "bmw-i7": ["#77818c", "#16191d"],
  "mercedes-benz": ["#a39a8d", "#22201d"],
  "toyota-land-cruiser-lc200-v8": ["#5f7078", "#13181a"],
  "audi-a6": ["#8d4a35", "#1f1310"],
  "toyota-prado": ["#6f7462", "#171913"],
  "toyota-fortuner": ["#7c5648", "#1c1412"],
  bmw: ["#5d6d80", "#12161c"],
  "honda-civic-rs-turbo": ["#96603c", "#20160f"],
  "audi-a5": ["#58606c", "#121519"],
  "audi-a4": ["#7f7468", "#1c1916"],
  "audi-a3": ["#814432", "#1c110e"],
  "toyota-revo": ["#6b6f5e", "#161812"],
  "jac-hunter": ["#54707a", "#101719"],
  "toyota-corolla": ["#a08a6c", "#231d16"],
  "suzuki-alto": ["#4f6a70", "#101718"],
};
const DEFAULT_TONE: [string, string] = ["#747b84", "#16181b"];

export type ShowroomItem = {
  slug: string; name: string; make: string; model: string; rate: number; categories: string[]; status: Vehicle["status"];
  description: string; image: string; ratio: number; cutout: boolean; tone: [string, string]; specs: string[];
};

/** Isolated car image for a vehicle, while its cover is still the stock photo the cut-out was made from. */
export function cutoutOf(v: Pick<Vehicle, "slug" | "images">) {
  const size = CUTOUTS[v.slug];
  return size && v.images[0]?.url.startsWith("/vehicles/") ? { src: `/cutouts/${v.slug}.webp`, ...size } : null;
}

/** Cars for the 3D showroom. Vehicles without any photo stay in the lists but not on the stage. */
export function showroomItems(vehicles: Vehicle[]): ShowroomItem[] {
  return vehicles.map((v) => {
    const cut = cutoutOf(v);
    return {
      slug: v.slug, name: vehicleName(v), make: v.make, model: v.model, rate: v.daily_rate, categories: v.categories, status: v.status,
      description: v.description, image: cut?.src ?? v.images[0]?.url ?? "", ratio: cut ? cut.width / cut.height : 16 / 9, cutout: Boolean(cut),
      tone: TONES[v.slug] ?? DEFAULT_TONE,
      specs: [v.seats && `${v.seats} seats`, v.transmission, v.fuel, v.model_year?.toString()].filter((s): s is string => Boolean(s)),
    };
  });
}
