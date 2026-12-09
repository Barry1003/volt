# volt. — gadget store web app

Next.js 16 + React 19 + Tailwind CSS 4. Built from the Figma file "Gadget Store – Explore Page".

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. No extra packages are needed. Icons and animations are written by hand, so there's nothing beyond what `create-next-app` installed.

## Pages

| Route | Screen |
| --- | --- |
| `/` | Explore: dark-to-light hero carousel, filters, product grid, repair promo |
| `/product/[slug]` | Product page: gallery, condition, colour, storage, Volt Care, anatomy, specs |
| `/cart` | Cart with quantity, Volt Care and free-delivery progress |
| `/checkout` | Contact, delivery speed, address, payment (with validation) |
| `/checkout/processing` | Payment confirmation, then redirects to the order |
| `/order/[id]` | Order confirmed with delivery timeline |
| `/order/[id]/track` | Live tracking: map with the rider's route, ETA, delivery code, rider contact. Try `/order/demo/track` |
| `/repairs` | Repair booking: device, problem, drop-off, time slot |
| `/repairs/booked/[id]` | Repair booked, with an Add to calendar (.ics) download |

## Where things live

- `lib/data.ts`: products, prices, colours, spec sheets, repair prices. **Edit this to change the stock.**
- `lib/cart.tsx`: cart and last order, saved in the browser (localStorage).
- `components/`: header, footer, product card, hero carousel, cart drawer, explore page.
- `public/products/`: product photos (transparent WebP).
- `app/globals.css`: design tokens (colours, fonts, animations).

This is a front-end prototype: there is no backend, payments are simulated and the order lives in the browser.

Order tracking is simulated too: the rider covers the route in 90 seconds, shown as a 26-minute trip. To go live, feed real GPS updates from your delivery provider into `useTrip()` in `app/order/[id]/track/page.tsx`; the map (`components/DeliveryMap.tsx`) only needs a progress value, or can be swapped for Mapbox or Google Maps with the same props.

## Google sign-in

"Continue with Google" shows on the sign-in page once both keys are set. Until then only phone sign-in shows.

1. In [Google Cloud Console](https://console.cloud.google.com/), create a project, open **Google Auth Platform**, and set up the consent screen as **External**, with the app name and your support email.
2. Under **Clients**, create an **OAuth client ID** of type **Web application**.
   - Authorised JavaScript origins: `https://<your-domain>` (and `http://localhost:3000` for local work)
   - Authorised redirect URIs: `https://<your-domain>/api/auth/callback/google` (and `http://localhost:3000/api/auth/callback/google`)
3. In Vercel, add the environment variables `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Set `BETTER_AUTH_URL` to `https://<your-domain>` so the redirect URI matches.
4. To make a Google account staff when it first signs in, add its address to `STAFF_EMAILS` (comma-separated). Anyone already signed in can be added in **Console → Settings → Team** by phone number or email.
