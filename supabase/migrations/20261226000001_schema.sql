-- Sufyan Car Rental: core schema.
-- Public visitors can read published content and submit reservation requests
-- through create_reservation(). Everything else needs an account in `admins`.

create table public.categories (
  slug text primary key check (slug ~ '^[a-z0-9-]+$'),
  name text not null check (length(name) between 1 and 60),
  sort_order int not null default 0
);

create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  make text not null check (length(make) between 1 and 60),
  model text not null default '' check (length(model) <= 80),
  daily_rate int not null check (daily_rate > 0),
  -- First entry is the primary category shown on cards.
  categories text[] not null check (cardinality(categories) > 0),
  status text not null default 'available' check (status in ('available', 'on_rent', 'maintenance')),
  is_published boolean not null default true,
  is_featured boolean not null default false,
  sort_order int not null default 0,
  description text not null default '',
  -- Specifications stay null until the business has verified them. The site hides nulls.
  seats int check (seats between 1 and 60),
  transmission text check (transmission in ('Automatic', 'Manual')),
  fuel text check (fuel in ('Petrol', 'Diesel', 'Hybrid', 'Electric')),
  model_year int check (model_year between 1980 and 2100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.vehicle_images (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  url text not null,
  storage_path text,
  alt text not null default '',
  sort_order int not null default 0,
  credit text,
  license text,
  source_url text,
  created_at timestamptz not null default now()
);
create index vehicle_images_vehicle_idx on public.vehicle_images (vehicle_id, sort_order);

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  vehicle_id uuid references public.vehicles (id) on delete set null,
  vehicle_name text,
  category text,
  customer_name text not null,
  phone text not null,
  pickup_location text not null,
  dropoff_location text not null,
  pickup_date date not null,
  return_date date not null,
  days int not null,
  daily_rate int,
  estimated_total int,
  message text,
  status text not null default 'new'
    check (status in ('new', 'confirmed', 'declined', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  check (return_date >= pickup_date)
);
create index reservations_created_idx on public.reservations (created_at desc);
create index reservations_phone_idx on public.reservations (phone, created_at);

create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  author text not null check (length(author) between 1 and 80),
  quote text not null check (length(quote) between 1 and 800),
  source text,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null check (length(question) between 1 and 200),
  answer text not null check (length(answer) between 1 and 1500),
  sort_order int not null default 0,
  is_published boolean not null default true
);

create table public.site_settings (
  id boolean primary key default true check (id),
  whatsapp_number text check (whatsapp_number ~ '^[1-9][0-9]{9,14}$'),
  phone text,
  email text,
  address text,
  facebook_url text check (facebook_url ~ '^https://'),
  instagram_url text check (instagram_url ~ '^https://'),
  tiktok_url text check (tiktok_url ~ '^https://')
);
insert into public.site_settings (id) values (true);

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- integrity

create function public.check_vehicle_categories() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (
    select 1 from unnest(new.categories) c
    where not exists (select 1 from public.categories k where k.slug = c)
  ) then
    raise exception 'Unknown vehicle category' using errcode = '23503';
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger vehicles_check before insert or update on public.vehicles
  for each row execute function public.check_vehicle_categories();

create function public.guard_category_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.slug = old.slug then return new; end if;
  if exists (select 1 from public.vehicles v where old.slug = any (v.categories)) then
    raise exception 'Category is still used by vehicles' using errcode = '23503';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger categories_guard before update or delete on public.categories
  for each row execute function public.guard_category_change();

-- ------------------------------------------------------------ authorisation

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid());
$$;

alter table public.categories enable row level security;
alter table public.vehicles enable row level security;
alter table public.vehicle_images enable row level security;
alter table public.reservations enable row level security;
alter table public.testimonials enable row level security;
alter table public.faqs enable row level security;
alter table public.site_settings enable row level security;
alter table public.admins enable row level security;

create policy "read categories" on public.categories for select using (true);
create policy "read published vehicles" on public.vehicles for select using (is_published or public.is_admin());
create policy "read images of visible vehicles" on public.vehicle_images for select
  using (exists (select 1 from public.vehicles v where v.id = vehicle_id));
create policy "read published testimonials" on public.testimonials for select using (is_published or public.is_admin());
create policy "read published faqs" on public.faqs for select using (is_published or public.is_admin());
create policy "read settings" on public.site_settings for select using (true);
create policy "read own admin row" on public.admins for select to authenticated using (user_id = auth.uid());

create policy "admin writes categories" on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin writes vehicles" on public.vehicles for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin writes images" on public.vehicle_images for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin writes testimonials" on public.testimonials for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin writes faqs" on public.faqs for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin updates settings" on public.site_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin reads reservations" on public.reservations for select to authenticated using (public.is_admin());
create policy "admin updates reservations" on public.reservations for update to authenticated using (public.is_admin()) with check (public.is_admin());

revoke all on all tables in schema public from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.vehicles, public.vehicle_images, public.testimonials, public.faqs, public.site_settings to anon, authenticated;
grant insert, update, delete on public.categories, public.vehicles, public.vehicle_images, public.testimonials, public.faqs to authenticated;
grant update on public.site_settings to authenticated;
grant select, update (status) on public.reservations to authenticated;
grant select on public.admins to authenticated;

-- ------------------------------------------------------ reservation requests
-- The only write path open to visitors. The price always comes from the
-- vehicles table, never from the browser.

create function public.create_reservation(
  p_vehicle_slug text,
  p_category text,
  p_customer_name text,
  p_phone text,
  p_pickup_location text,
  p_dropoff_location text,
  p_pickup_date date,
  p_return_date date,
  p_message text
) returns table (reference text, vehicle_name text, days int, daily_rate int, estimated_total int)
language plpgsql security definer set search_path = '' as $$
declare
  v public.vehicles;
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  v_days int;
  v_ref text;
  v_name text;
begin
  if length(trim(coalesce(p_customer_name, ''))) not between 2 and 80 then raise exception 'INVALID_NAME'; end if;
  if length(v_phone) not between 10 and 15 then raise exception 'INVALID_PHONE'; end if;
  if length(trim(coalesce(p_pickup_location, ''))) not between 2 and 120
    or length(trim(coalesce(p_dropoff_location, ''))) not between 2 and 120 then raise exception 'INVALID_LOCATION'; end if;
  if length(coalesce(p_message, '')) > 600 then raise exception 'INVALID_MESSAGE'; end if;
  if p_pickup_date is null or p_return_date is null
    or p_pickup_date < (now() at time zone 'Asia/Karachi')::date
    or p_return_date < p_pickup_date
    or p_return_date - p_pickup_date > 365 then raise exception 'INVALID_DATES'; end if;

  if coalesce(p_vehicle_slug, '') <> '' then
    select * into v from public.vehicles x
      where x.slug = p_vehicle_slug and x.is_published and x.status <> 'maintenance';
    if not found then raise exception 'VEHICLE_UNAVAILABLE'; end if;
    v_name := trim(v.make || ' ' || v.model);
  elsif coalesce(p_category, '') <> ''
    and not exists (select 1 from public.categories c where c.slug = p_category) then
    raise exception 'INVALID_CATEGORY';
  end if;

  -- Serialise per phone number so the limit holds under concurrent requests.
  perform pg_advisory_xact_lock(hashtext(v_phone));
  if (select count(*) from public.reservations r
      where r.phone = v_phone and r.created_at > now() - interval '1 hour') >= 5 then
    raise exception 'RATE_LIMITED';
  end if;

  v_days := greatest(1, p_return_date - p_pickup_date);
  v_ref := 'SCR-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  insert into public.reservations (reference, vehicle_id, vehicle_name, category, customer_name, phone,
    pickup_location, dropoff_location, pickup_date, return_date, days, daily_rate, estimated_total, message)
  values (v_ref, v.id, v_name, coalesce(v.categories[1], nullif(p_category, '')), trim(p_customer_name), v_phone,
    trim(p_pickup_location), trim(p_dropoff_location), p_pickup_date, p_return_date, v_days, v.daily_rate,
    v.daily_rate * v_days, nullif(trim(coalesce(p_message, '')), ''));

  return query select v_ref, v_name, v_days, v.daily_rate, v.daily_rate * v_days;
end $$;
revoke all on function public.create_reservation from public;
grant execute on function public.create_reservation to anon, authenticated;
