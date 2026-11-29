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
| `/repairs` | Repair booking: device, problem, drop-off, time slot |
| `/repairs/booked/[id]` | Repair booked, with an Add to calendar (.ics) download |

## Where things live

- `lib/data.ts`: products, prices, colours, spec sheets, repair prices. **Edit this to change the stock.**
- `lib/cart.tsx`: cart and last order, saved in the browser (localStorage).
- `components/`: header, footer, product card, hero carousel, cart drawer, explore page.
- `public/products/`: product photos (transparent WebP).
- `app/globals.css`: design tokens (colours, fonts, animations).

This is a front-end prototype: there is no backend, payments are simulated and the order lives in the browser.
