# DollNepal

Cute Gifts • Dolls • Love — a "minimal premium, playful colors" e-commerce store for
DollNepal, built with **Next.js (App Router) + Tailwind CSS + Firebase**.

Customers browse the catalogue, add items to a cart, check out with their name/phone/
delivery address, and land on a dedicated order page to pay via eSewa or Fonpay (or
confirm on WhatsApp with an auto-generated PDF invoice). Orders can be tracked by
Order ID or phone number, with a modular Nepal Can Move (NCM) integration that falls
back to a mock simulator until real API keys are added. The admin panel manages
products (with direct gallery-to-cloud-storage uploads) and orders.

## Stack

- **Next.js 16** (App Router, Server Actions, Server Components)
- **Tailwind CSS v4** — brand palette extracted from the logo (pink → purple gradient, gold accents)
- **Firebase** — Firestore (products, orders), Storage (product photos), Auth (admin login)
- **jsPDF + jspdf-autotable** — client-side invoice PDF generation
- No traditional payment gateway integration yet — eSewa/Fonpay are shown as QR/ID
  placeholders per the spec, with env vars wired up for when real merchant credentials exist

> ⚠️ This is a Next.js **16.3** project — meaningfully newer than most models' training
> data (Cache Components, `proxy.ts` replacing `middleware.ts`, `params`/`searchParams`
> as Promises, etc). If you're picking this up with an LLM's help, point it at
> `node_modules/next/dist/docs/` first — see `node_modules/next/AGENTS.md`.

## Project structure

```
src/
  app/                    routes (App Router)
    admin/(dashboard)/    products & orders management, session-gated
    admin/login/          admin sign-in (Firebase Auth)
    product/[slug]/       product detail
    order/[orderId]/      order summary + payment (noindex)
    track/                order tracking (Order ID or phone)
    cart/, checkout/       cart + checkout flow
    sitemap.ts, robots.ts  dynamic SEO files
  components/             UI components (storefront, cart, admin, order, track)
  lib/
    firebase/             client.ts (Auth+Storage) / admin.ts (Firestore/Auth/Storage, Admin SDK)
    data/                 server-only Firestore reads (products.ts, orders.ts)
    actions/              Server Actions — all writes go through here (auth.ts, products.ts, orders.ts)
    ncm.ts                Nepal Can Move tracking integration + mock fallback
    pdf/invoice.ts         client-side PDF invoice generator
    whatsapp.ts, currency.ts, orderId.ts, types.ts
  proxy.ts                protects /admin/* (Next 16's renamed middleware.ts)
firebase.json, firestore.rules, storage.rules, .firebaserc   Firebase Emulator Suite config
scripts/seed-emulator.mjs                                     seeds emulator with admin user + dummy products
```

## Running locally (Firebase Emulator Suite — no real project needed)

Everything works out of the box against local emulators; `.env.local` is already
configured for this (`NEXT_PUBLIC_USE_FIREBASE_EMULATORS=true`, `demo-dollnepal` project).

```bash
# Terminal 1 — Firestore/Auth/Storage emulators (keep running)
npm run emulators

# Terminal 2 — seed the admin user + 12 dummy products (run once, or after emulators:start --import wipes data)
npm run seed

# Terminal 3 — the app
npm run dev
```

Then visit `http://localhost:3000`. Admin panel: `http://localhost:3000/admin/login`
— credentials printed by `npm run seed` (default `admin@dollnepal.com.np` /
`DollNepal123!`, from `.env.local`'s `ADMIN_EMAIL` / `ADMIN_SEED_PASSWORD`).

The Emulator UI (Firestore/Auth/Storage data browser) is at `http://localhost:4000`.

## Connecting a real Firebase project

1. Create a Firebase project, enable **Firestore**, **Storage**, and **Authentication**
   (Email/Password provider).
2. Copy `.env.local.example` to `.env.local`, fill in the `NEXT_PUBLIC_FIREBASE_*` keys
   (Project settings → General) and the Admin SDK fields (Project settings → Service
   accounts → Generate new private key). Set `NEXT_PUBLIC_USE_FIREBASE_EMULATORS=false`.
3. Create exactly one Firebase Auth user (Email/Password) for yourself and set
   `ADMIN_EMAIL` to that address — that's the only account `/admin` will accept.
4. Deploy the security rules: `npx firebase-tools deploy --only firestore:rules,storage:rules`.
5. Run the seed script's product-seeding logic once against the real project (or just
   add products through `/admin`).

## Environment variables

**Courier tracking (`/track`)** — `NCM_API_KEY` and `UPAYA_API_KEY` (server-side only, see
`.env.example`). While they hold the `DUMMY_…_REPLACE_ME` placeholders, `/track` shows labelled
demo timelines for NCM / Upaya tracking IDs; replace them with real keys to fetch live scans.
Optional: `NCM_BASE_URL`, `UPAYA_API_URL`.

See `.env.local.example` for the full schema. Payment gateways (`ESEWA_*`,
`FONPAY_*`) and NCM tracking (`NCM_*`) are intentionally blank placeholders — the app
works fully without them:

- **eSewa / Fonpay**: the order page shows QR-code placeholders
  (`public/payment/*.svg`) and ID placeholders (`src/components/order/PaymentTabs.tsx`)
  to swap for your real merchant QR codes and IDs. "I Have Paid" just flips the order
  to `pending_verification` for manual reconciliation — there's no live payment gateway
  call here yet.
- **NCM**: `src/lib/ncm.ts` calls the real NCM status endpoint when
  `NCM_API_KEY`/`NCM_VENDOR_ID`/`NCM_API_URL` are set and the order has an
  `ncmTrackingId` (set by the admin when marking an order dispatched). Otherwise it
  simulates the same 5-step timeline from the order's own `shippingStatus`, which the
  admin panel controls — swap in the real response mapping once NCM's API docs are in hand.

## Security notes (read before going to production)

- **Admin auth**: real Firebase Auth + a signed session cookie
  (`adminAuth.createSessionCookie`), gated by `ADMIN_EMAIL` — only one account can ever
  sign in. `src/proxy.ts` does a fast cookie-presence redirect for UX; the actual
  cryptographic check runs server-side in `requireAdminSession()` on every admin
  Server Action and the dashboard layout. Firestore/Storage rules deny all direct
  client writes — every mutation goes through the Admin SDK in `src/lib/actions/`.
- **"I Have Paid"** (`markPaymentSubmittedAction`) is intentionally public — the
  customer calls it from their own order page. It only flags an order for manual
  verification; it can't mark anything as actually paid. Knowing an Order ID is enough
  to trigger it, which is an acceptable prototype-level tradeoff given the low stakes,
  but worth hardening (e.g. rate limiting) before scale.
- **Storage uploads**: any signed-in Firebase Auth user can upload to `/products/**`
  (see `storage.rules`) — fine since this app has no public sign-up and only the admin
  ever authenticates, but revisit if that assumption changes.
- Order data (name, phone, address) is never client-readable/writable directly —
  see `firestore.rules`.

## What's still a placeholder

- Product photos for seed data are generated on-brand SVGs (`public/products/*.svg`,
  gradient + emoji) — swap for real photography, or just re-upload through `/admin`.
- eSewa/Fonpay QR codes (`public/payment/*.svg`) and IDs (`PaymentTabs.tsx`) are
  placeholders — replace with your real ones.
- TikTok/Instagram footer links are `#` placeholders per the brief.

## Discounts, stock, hidden products and hero banner

Product documents (`products/{id}`) gain three optional fields — existing products keep working without them:

| Field | Type | Default | Meaning |
|---|---|---|---|
| `discountPercent` | number 0–100 | `0` | Percentage off. `price` is never changed; the final price is derived (`src/lib/pricing.ts`). |
| `isOutOfStock` | boolean | `false` | "Out of Stock" badge, Add to Cart disabled, orders for it are rejected. |
| `isHidden` | boolean | `false` | Hidden from shop, trending, home, sitemap and the product page (404). Still visible in admin. |

A new document `settings/hero` stores `{ imageUrl, imagePath, mobileImageUrl, mobileImagePath, updatedAt }` for the homepage
banner (Admin → Hero banner). Phones (< 768 px) show the mobile banner when set, larger screens the desktop banner; with only one
set it is used everywhere, and with none the hero uses solid `#2C3480`.
Order items now store the **charged** unit price in `price`, plus `originalPrice` and `discountPercent` when discounted.


## Colours and extra photos

Products can have extra photos (`gallery: string[]`) and colour options (`colors: [{ name, hex, images[] }]`).
Customers pick a colour on the product page (the gallery switches to that colour's photos); the colour and its photo are
saved on the cart line and the order item (`items[].color`, `items[].image`). Products with colours can't be added from the
product cards — the card links to the product page — and the server rejects an order line without a valid colour.
Uploaded files that are removed from a product are deleted from Vercel Blob when you save.


## Colour stock and delivered orders

- **Per-colour stock:** each product colour has `inStock` (default `true`, so existing products are unaffected). Admin → Products shows
  a chip per colour — one click flips it between In stock and Out of stock (photos are kept). Out-of-stock colours and their photos are
  hidden from customers; if every colour is out of stock the product shows as Out of Stock. The server re-checks stock when an order is placed.
- **Photos per colour:** in the product form every photo has a dropdown to map it to a colour (or back to "General").
- **Delivered orders:** orders stay in the single `orders` collection (so the order page, tracking, invoices, payment proof and links keep working).
  Setting shipping status to *delivered* stamps `deliveredAt`; moving it back clears it. Admin → Orders has **Active orders** and **Delivered**
  tabs (`getActiveOrders()` uses `shippingStatus in [...]`, `getDeliveredOrders()` uses `== "delivered"`; both sort in memory, so no composite
  index or rules change is needed). Orders delivered before this change show their last-updated date as the delivery date.


## NCM delivery prices, home/branch pickup and cash on delivery

Checkout lets the customer type a district/city (NCM branch list), see the live NCM price for **Home delivery** and **Branch pickup**,
and choose **Cash on delivery** (pay the delivery fee online now, the rest in cash) or **Pay in full now**.
Prices are for parcels up to 2 kg; the base rate is added again for every extra 1 kg (same rule as before). The server re-fetches the NCM
rate when the order is placed, so the price can't be changed in the browser.

Environment variables (Vercel → Settings → Environment Variables, server-side only — never commit them):

| Name | Meaning |
|---|---|
| `NCM_API_TOKEN` | your NCM API token (required for live prices) |
| `NCM_ORIGIN_BRANCH` | optional — the NCM branch your parcels start from (default `TINKUNE`) |
| `NCM_BASE_URL` | optional — default `https://portal.nepalcanmove.com/api/v1` |
| `NCM_TYPE_HOME` / `NCM_TYPE_BRANCH` | optional — rate `type` strings if your NCM account uses different ones |

Without `NCM_API_TOKEN` (or if NCM is unreachable) checkout automatically falls back to the fixed Inside/Outside Valley rates.
New order fields: `deliveryMethod`, `deliveryDestination`, `paymentOption`, `payNow`, `payOnDelivery` (older orders default to home delivery / pay in full).


## Payments, order history, search (added)

- **Payment QR + proof:** QR codes and account details live in `src/lib/paymentMethods.ts` (images in `public/payment/`). The customer
  uploads a JPG/PNG screenshot (checked for real file type and 5 MB), it goes to Vercel Blob via `/api/upload-proof`, and
  `markPaymentSubmittedAction` verifies the file exists, stores the URL and sets `paymentStatus: "pending_verification"`
  ("Verifying payment"). Customers can replace a wrong screenshot; admins see a "waiting for verification" filter and a
  one-tap "mark as paid" in Admin → Orders.
- **Deleting orders:** Admin → Orders → open an order → *Delete order* (confirmation; paid orders also need the order ID typed).
  Customers: Track page → *Your recent orders* (kept in this device's localStorage). Unpaid, untouched orders are really deleted
  (after re-entering the checkout phone number); anything else is only removed from that device's list.
- **Search / filters:** navbar search (press `/`) uses `GET /api/products/search` (60 s in-memory cache to protect the Firestore
  free-tier reads); the shop filters instantly in the browser and mirrors filters into the URL
  (`/shop?q=doll&min=500&max=2000&sort=price-asc&category=Gifts&stock=1`). The Daraz-style budget filter (Min/Max boxes and a slider,
  Rs. 0 – 20,000) compares the discounted price and is inclusive.

## SEO / speed (added)

- Set `NEXT_PUBLIC_SITE_URL` (e.g. `https://dollnepal.vercel.app`, no trailing slash) in Vercel: canonical URLs, the sitemap,
  OpenGraph images, JSON-LD and `/llms.txt` all build on it.
- Home, category pages (`/category/dolls|bouquets|gifts|combos`), trending, product and send-gifts pages are static + ISR
  (refreshed every minute and instantly after an admin product edit via the `products` cache tag). `/shop` stays dynamic
  because filters live in the URL, but reads the same cached catalogue.
- Structured data: Store/OnlineStore + WebSite (SearchAction) site-wide, Product + BreadcrumbList on products,
  CollectionPage/ItemList + BreadcrumbList + FAQPage on categories, FAQPage on home/help/send-gifts.
  Keep FAQ and shop facts in `src/lib/siteInfo.ts`, `src/lib/categories.ts` and `src/lib/faq.ts` and `src/app/help/page.tsx` in line with real policies.
- `robots.ts` allows search engines and AI crawlers on the public catalogue; `/llms.txt` summarises the shop for AI assistants.
- Fonts load through `next/font` (needs internet at build time, which Vercel has).

## SEO, AEO & GEO

- **Canonical host:** `NEXT_PUBLIC_SITE_URL` defaults to `https://www.dollnepal.shop`. In Vercel set it to that value and make `www.dollnepal.shop` the *primary* domain
  (the apex `dollnepal.shop` then redirects to it; `next.config.ts` also redirects the apex when the site URL starts with `www.`).
- **Every public route** builds its metadata with `pageMetadata()` (`src/lib/seo.ts`): title (≤ 60 chars incl. brand), description (150–160 chars via `fitDescription`),
  canonical, OpenGraph and Twitter card. Product pages build theirs from the product.
- **Structured data:** `Store` + `OnlineStore` + `Organization` and `WebSite` + `SearchAction` (root layout), `Product` + `Offer` and `BreadcrumbList` (product pages),
  `BreadcrumbList` (`/shop`, `/send-gifts-to-nepal`, category pages), `FAQPage` (every page that shows a `FaqList`). All JSON-LD goes through `jsonLd()` which escapes `<` as `\u003c`.
- **Answer-first FAQs:** `src/lib/faq.ts` (40–60 word answers) is shown in the Help centre (together with the ordering questions), `/shop` and `/send-gifts-to-nepal`. The home page has no FAQ block. The occasion / collection links live in Help → "Gift ideas & collections".
- **Collections:** `src/lib/categories.ts` defines the category pages (dolls, bouquets, tumblers, combos) and rule-based collection pages (big teddy, rose bouquet, chocolate bouquet,
  Valentine, birthday, anniversary, for her, for him) served at `/category/<slug>`. Rule-based collections with no matching product are `noindex` and left out of the sitemap.
- **Sitemap / robots / llms.txt:** `src/app/sitemap.ts` (products use their real `updatedAt`), `src/app/robots.ts` (Googlebot, Bingbot and the AI search crawlers allowed; admin, cart, checkout,
  orders and API blocked), `/llms.txt` (a route, so it always matches the live catalogue).
- Put extra official social profile URLs (e.g. the `@Dollnepal` page) in `SITE_INFO.extraSocialUrls` (`src/lib/siteInfo.ts`) — they are added to the structured data.
- The old **Gifts** category is now **Tumbler**. Products saved with category `Gifts` are shown under Tumbler automatically; `/category/gifts` redirects to `/category/tumblers`.
