# Sufyan Car Rental

Demo website for Sufyan Car Rental, Karachi.
Next.js 16 (App Router), Tailwind CSS 4, React Three Fiber, GSAP, Motion, Lenis.

There is no backend yet. Cars and text come from files, and the booking form checks a request and shows the total **but does not save or
send it**.

## Run it

```sh
npm install
npm run dev
```

Set `NEXT_PUBLIC_WHATSAPP_NUMBER` in `.env.local` to show the WhatsApp buttons (see `.env.example`).

## Change the content

| File | What |
|---|---|
| `src/data/vehicles.json` | Cars, daily rates, status (`available`, `on_rent`, `maintenance`), photos |
| `src/data/content.json` | Contact details, categories, questions, reviews |

## Add a backend later (Convex)

Two files connect the site to its data:

- `src/lib/data.ts`: every read. Replace the function bodies and keep the return types in `src/lib/types.ts`.
- `src/app/actions.ts`: `submitReservation`. Store the request where the reference is created. Add a limit on requests per phone number, and
  remove the demo line from the confirmation in `src/components/booking/booking-form.tsx`.

## Where things are

| Path | What |
|---|---|
| `src/lib/booking.ts` | Date rules, price estimate, WhatsApp message |
| `src/components/stage` | The 3D scene: `state.ts` holds the camera pose and showroom position, `set.tsx` the room and light, `suv.tsx` the car, `lineup.tsx` the fleet |
| `src/components/home/director.tsx` | Homepage camera moves, one pose per `[data-beat]` section |
| `src/lib/showroom.ts` | Cut-out and backdrop colour for each vehicle |
| `src/app/globals.css` | Colours, type scale, entrance and page-transition motion |

## Checks

```sh
npm run typecheck && npm run lint && npm test && npm run build
```

## Photos

Vehicle photos come from Wikimedia Commons under the licences listed on `/photo-credits`. Keep that page while they are in use.

The showroom uses cut-outs of those photos in `public/cutouts`. For a photo of the real car, save its cut-out (WebP with transparency) as `public/cutouts/<slug>.webp` and put its size in
`src/media/cutouts.json`.

## 3D car

`public/models/concept-suv.glb` is a design concept by ming_he (CC BY 4.0, modified), not a rental car. The licence requires the credit on
`/photo-credits`. Without WebGL the site shows stills from the scene, and with reduced motion the camera cuts instead of travelling.
