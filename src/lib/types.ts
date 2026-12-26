export type Category = { slug: string; name: string; sort_order: number };

export type VehicleImage = {
  id: string;
  url: string;
  storage_path: string | null;
  alt: string;
  sort_order: number;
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
  id: string;
  slug: string;
  make: string;
  model: string;
  daily_rate: number;
  categories: string[];
  status: VehicleStatus;
  is_published: boolean;
  is_featured: boolean;
  sort_order: number;
  description: string;
  seats: number | null;
  transmission: (typeof TRANSMISSIONS)[number] | null;
  fuel: (typeof FUELS)[number] | null;
  model_year: number | null;
  images: VehicleImage[];
};

export const RESERVATION_STATUSES = ["new", "confirmed", "declined", "completed", "cancelled"] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export type Reservation = {
  id: string;
  reference: string;
  vehicle_name: string | null;
  category: string | null;
  customer_name: string;
  phone: string;
  pickup_location: string;
  dropoff_location: string;
  pickup_date: string;
  return_date: string;
  days: number;
  daily_rate: number | null;
  estimated_total: number | null;
  message: string | null;
  status: ReservationStatus;
  created_at: string;
};

export type Testimonial = { id: string; author: string; quote: string; source: string | null; is_published: boolean };
export type Faq = { id: string; question: string; answer: string; sort_order: number; is_published: boolean };

export type SiteSettings = {
  whatsapp_number: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  tiktok_url: string | null;
};
