export type Category = { slug: string; name: string };

export type VehicleImage = {
  id: string;
  url: string;
  alt: string;
  credit: string | null;
  license: string | null;
  source_url: string | null;
};

export const VEHICLE_STATUSES = ["available", "on_rent", "maintenance"] as const;
export type VehicleStatus = (typeof VEHICLE_STATUSES)[number];
export const VEHICLE_STATUS_LABEL: Record<VehicleStatus, string> = {
  available: "Available",
  on_rent: "On rent",
  maintenance: "In maintenance",
};

export const TRANSMISSIONS = ["Automatic", "Manual"] as const;
export const FUELS = ["Petrol", "Diesel", "Hybrid", "Electric"] as const;

export type Vehicle = {
  slug: string;
  make: string;
  model: string;
  daily_rate: number;
  categories: string[];
  status: VehicleStatus;
  description: string;
  seats: number | null;
  transmission: (typeof TRANSMISSIONS)[number] | null;
  fuel: (typeof FUELS)[number] | null;
  model_year: number | null;
  images: VehicleImage[];
};

export type Testimonial = { author: string; quote: string; source: string | null };
export type Faq = { id: string; question: string; answer: string };

export type SiteSettings = {
  whatsapp_number: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  tiktok_url: string | null;
};
