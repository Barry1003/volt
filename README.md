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

- `lib/data.ts`: the built-in products, repair prices. Staff add products, and change any product's name, prices, colours, specs and photos, in Console → Products (saved in the `product` and `listing` tables; `lib/catalogue.ts` merges them).
- `lib/cart.tsx`: cart and last order, saved in the browser (localStorage).
- `components/`: header, footer, product card, hero carousel, cart drawer, explore page.
- `public/products/`: product photos (transparent WebP).
- `app/globals.css`: design tokens (colours, fonts, animations).

This is a front-end prototype: there is no backend, payments are simulated and the order lives in the browser.

Order tracking is simulated too: the rider covers the route in 90 seconds, shown as a 26-minute trip. To go live, feed real GPS updates from your delivery provider into `useTrip()` in `app/order/[id]/track/page.tsx`; the map (`components/DeliveryMap.tsx`) only needs a progress value, or can be swapped for Mapbox or Google Maps with the same props.

## Going live on Vercel

1. Connect the Neon database: `DATABASE_URL` (Neon's Vercel integration also adds `DATABASE_URL_UNPOOLED`, used for migrations).
2. Add `BETTER_AUTH_SECRET` (any long random string, e.g. `openssl rand -base64 32`).
3. Redeploy. Every Vercel build with a database runs `prisma migrate deploy` first (`scripts/migrate-on-deploy.mjs`; `SKIP_DB_MIGRATE=1` turns it off), so the tables always match the code.

### Product photos (Neon object storage)

Staff add photos of every side of a product in Console → Products → a product (or New product). The browser shrinks each to 1600px WebP, the server checks it is a real image and puts it in a Neon bucket, and `listing.photos` keeps the keys in order, cover first. On the product page shoppers drag to turn through them, and can open each one full screen and zoom in. The shop serves it from `/api/photos/<key>` (cached for good: every upload gets a new key), so the bucket can stay private.

1. Neon console → your project → branch `main` → **Object storage** → **New bucket**: name `product-photos`, access private.
2. **Connect** → **Storage** → **Parameters only**: copy the four values.
3. In Vercel add them as `NEON_STORAGE_ENDPOINT` (AWS_ENDPOINT_URL_S3), `NEON_STORAGE_REGION` (AWS_REGION), `NEON_STORAGE_KEY_ID` (AWS_ACCESS_KEY_ID), `NEON_STORAGE_SECRET` (AWS_SECRET_ACCESS_KEY), plus `NEON_STORAGE_BUCKET` if the bucket has another name. Vercel reserves the `AWS_*` names, so they can't be used as they are. Redeploy.

Locally, with none of these set, uploads are kept in memory.

If the database can't be read, shop pages still load with every listing and the default delivery fees, and the error goes to the Vercel logs as `[db] … failed`.

## Email sign-in and sign-up

The sign-in and sign-up pages offer email and phone. Email supports either a one-time code or a password. Both use Better Auth on the same account database as phone and Google. The first successful sign-in code creates an account and verifies its email. Password sign-up requires an email verification code before password sign-in is allowed. Codes expire after 10 minutes and have five attempts. Locally, with no `RESEND_API_KEY` or `DATABASE_URL`, the form shows a demo code of `123456` instead of sending mail. Deployed sites never use this email demo code.

To send real codes, set `RESEND_API_KEY` and a verified `EMAIL_FROM` address in Vercel and redeploy. `DATABASE_URL` and `BETTER_AUTH_SECRET` are also required for deployed accounts. If Resend is not configured, email-code sign-in and password sign-up are unavailable; existing verified accounts can still sign in with a password. Phone and Google remain available where configured. A user who forgets a password can sign in with an email code when mail is configured.

Phone-only accounts currently use placeholder email addresses. A person who later signs up with an email creates a separate account; joining those accounts needs a separate verified linking flow.

## Google sign-in

"Continue with Google" shows on the sign-in page once one of these is set up. Email and phone remain available independently.

### With Neon Auth (no Google keys needed)

Neon Auth (Neon console → **Settings → Better Auth**) does the Google part, using Neon's shared Google keys or your own; volt. still makes its own account and session (`lib/neon-google.ts`).

1. In the Neon console, under **Settings → Better Auth**, copy the **Auth URL** and turn on Google under **OAuth providers**.
2. Under **Trusted domains**, add `https://<your-domain>` (for example `https://volt-teal-psi.vercel.app`).
3. In Vercel, add `NEON_AUTH_BASE_URL` = that Auth URL, and redeploy.

Neon's shared keys are meant for development: Google's consent screen shows Neon's name and logo. Before launch, add your own Google client in the same Neon screen (redirect URI `<Auth URL>/callback/google`); nothing changes in Vercel.

### With your own Google keys

Used only when `NEON_AUTH_BASE_URL` isn't set.

1. In [Google Cloud Console](https://console.cloud.google.com/), create a project, open **Google Auth Platform**, and set up the consent screen as **External**, with the app name and your support email.
2. Under **Clients**, create an **OAuth client ID** of type **Web application**.
   - Authorised JavaScript origins: `https://<your-domain>` (and `http://localhost:3000` for local work)
   - Authorised redirect URIs: `https://<your-domain>/api/auth/callback/google` (and `http://localhost:3000/api/auth/callback/google`)
3. In Vercel, add the environment variables `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Set `BETTER_AUTH_URL` to `https://<your-domain>` so the redirect URI matches.

### Staff

To make a Google account staff, add its address to `STAFF_EMAILS` (comma-separated). With Neon Auth, a listed address that already has an account is made staff the next time it signs in. Anyone already signed in can also be added in **Console → Settings → Team** by phone number or email.
