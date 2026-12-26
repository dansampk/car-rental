# Sufyan Car Rental

Website, booking requests and admin panel for Sufyan Car Rental, Karachi.
Next.js 16 (App Router, Cache Components), Supabase, Tailwind CSS 4, React Three Fiber, GSAP, Motion, Lenis.

## Run it locally

No Supabase account needed. `db:local` runs the real migrations on a local Postgres.

```sh
npm install
npm run db:local     # terminal 1, leave running (add -- --reset for a clean database)
npm run dev          # terminal 2
```

`.env.local` for local work:

```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=local
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Admin: `/admin`, signing in with `admin@local.test` / `local-admin-pass` (local database only).

## Go live

1. Create a Supabase project. In the SQL editor run, in order, both files in `supabase/migrations`, then `supabase/seed.sql`.
2. In Authentication, turn off public sign-ups and add a user for the owner. Make them an admin:
   ```sql
   insert into public.admins (user_id) select id from auth.users where email = 'owner@example.com';
   ```
3. Set the variables from `.env.example` on your host. The service role key is not used anywhere.
4. Build and deploy. The build reads the database, so it fails if the variables are missing.
5. Sign in at `/admin`, open Settings and add the WhatsApp number and contact details.

**Already have a Supabase project with vehicles?** Don't run the migrations over it. Map its tables to the shapes in
`src/lib/types.ts` inside `src/lib/data.ts` and `src/app/admin/actions.ts`, or export the rows into this schema.

## Where things are

| Path | What |
|---|---|
| `src/lib/booking.ts` | Date rules, price estimate, WhatsApp message |
| `src/lib/data.ts` | Every public database read, cached and tagged |
| `src/app/actions.ts` | Reservation request |
| `src/app/admin` | Admin pages and actions |
| `src/app/globals.css` | Colours, type scale, entrance and page-transition motion |
| `src/components/stage` | The 3D scene: `state.ts` holds the camera pose and showroom position, `set.tsx` the room and light, `suv.tsx` the car, `lineup.tsx` the fleet |
| `src/components/home/director.tsx` | Homepage camera moves, one pose per `[data-beat]` section |
| `src/lib/showroom.ts` | Cut-out and backdrop colour for each vehicle |
| `supabase/migrations` | Schema, row level security, `create_reservation()` |
| `scripts/build-seed.mjs` | Inventory, FAQ and photo list that generate `supabase/seed.sql` |

Admin edits appear on the site immediately. Changes made directly in Supabase can take up to an hour.

## Checks

```sh
npm run typecheck && npm run lint && npm run build
npm test             # needs npm run db:local
```

## Photos

Vehicle photos come from Wikimedia Commons under the licences listed on `/photo-credits`. Keep that page while they are in use.
Photos uploaded in the admin replace them.

The showroom uses cut-outs of those photos in `public/cutouts`. As soon as a vehicle's cover photo is an upload, the showroom shows
that photo instead. For the full effect, save a cut-out of the real car (WebP with transparency) as `public/cutouts/<slug>.webp`, put its size in
`src/media/cutouts.json` and adjust `cutoutOf` in `src/lib/showroom.ts`.

## 3D car

`public/models/concept-suv.glb` is a design concept by ming_he (CC BY 4.0, modified), not a rental car. The licence requires the credit on
`/photo-credits`. Without WebGL the site shows stills from the scene, and with reduced motion the camera cuts instead of travelling.
