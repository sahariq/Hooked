# Hooked - Full Stack Crochet Store (Islamabad, Pakistan, delivers across Pakistan)

Two projects: 

- **`hooked/`** - the React storefront (Vite + React Router), coquette pink/blue themed with crochet motifs (hooks, scissors, stitches) throughout
- **`hooked-backend/`** - the Node/Express + PostgreSQL API (products, cart, orders, customer accounts, currency, admin)

## 1. Set up the database

```bash
createuser hooked --pwprompt
createdb hooked --owner=hooked
```

## 2. Set up the backend

```bash
cd hooked-backend
cp .env.example .env
# edit .env - see "Environment variables" below

npm install
npm run migrate        # creates all tables
npm run seed            # loads categories + 12 starter products (priced in PKR) + admin user
npm run seed:currency  # sets up Pakistan (delivery Rs 250, cash on delivery) and PKR
npm run import:reviews -- reviews.json   # optional: bulk-load customer reviews
npm run dev              # starts the API on http://localhost:4000
```

## 3. Set up the frontend

```bash
cd hooked
cp .env.example .env
# VITE_API_URL should point at your backend

npm install
npm run dev   # http://localhost:3000
```

## What's new in this build

### Localization
- Delivery is **Pakistan only**: prices are always in rupees (PKR) and there is one flat delivery charge, set on Pakistan in the `countries` table (`shipping_flat_cents`). There is no country or currency picker.

### Customer accounts
- Email/password signup + login (JWT, separate token namespace from admin so the two can never cross-authenticate)
- Account page: order history + saved addresses (add/remove, default address)
- Guest checkout is still fully supported - accounts are optional, not required

### Checkout & payments
- **Cash on Delivery** - only offered when shipping to Pakistan (enforced server-side, not just hidden in the UI)
- **Easypaisa** (Pakistan) and **bank transfer** (any country, or the ones you list) - manual payments, no merchant account or gateway needed:
  1. At checkout the customer picks Easypaisa or bank transfer. The order is created and its stock reserved.
  2. The order page (and the "how to pay" email) shows your account details, the exact amount in PKR, and the order number to use as the payment note.
  3. The customer sends the money and enters their transaction ID on the order page. You get an email.
  4. In **Admin → Orders → Payments to check**, compare the transaction ID with your Easypaisa / bank app, then click **Confirm payment** (the customer gets a confirmation email) or **Not received** (they're asked to re-check and get 24 more hours).
  5. Orders that are never paid release their stock after `PAYMENT_WINDOW_HOURS` (48 by default). Orders with a reported transaction ID are never released automatically - they wait for you.
  - Each method switches on as soon as its account details are set in `.env` (see `hooked-backend/.env.example`). Account numbers never live in the code.
  - One transaction ID can't be used for two orders.
- Order confirmation page (`/order/:id?token=…`) shows the itemized receipt. The token comes from checkout and the order emails; signed-in customers don't need it.
- **Emails** (order confirmations, payment instructions, payment received / not found, custom-request replies, and alerts to you when a customer reports a payment or sends a custom request) go out through **Gmail** (SMTP_USER + an app password, no domain needed) or **Resend** (needs a verified domain). With neither set, they're only printed to the server console and the order page tells customers to save their order link instead of claiming an email was sent. Test with `npm run email:test -- you@example.com` in `hooked-backend/`.

### Reviews
- Real customer reviews only. A product's stars and review count are calculated from its published reviews; products with no reviews show no stars.
- A review can belong to a product (shown on that product's page) or to the whole shop (shown in the "kind words" section on the home page, which stays hidden until there's at least one).
- Add, edit, hide or delete reviews in **Admin → Reviews**. There is no public "write a review" form, so nobody else can post one.
- To load several at once, put them in a JSON file and run `npm run import:reviews -- reviews.json` from `hooked-backend/` (format at the top of `src/db/importReviews.js`). Re-running the same file skips reviews already there.

### Product photos
- Put photos in `hooked/public/images/products/` (square, about 1200px, WebP or JPG, ideally under 250 KB), then in **Admin → Products → Edit** list them in the Photos box, one per line, e.g. `/images/products/strawberry-keychain-1.webp`. The first is the main photo; the rest show as a gallery on the product page. `https://` links work too.
- Until a product has a photo it shows its illustration (the "Illustration" dropdown). Illustrations are Fluent Emoji by Microsoft (MIT licence), stored in `hooked/public/illustrations/` with the licence file.
- The maker photo on the home and About pages is set at the top of `hooked/src/components/MakerSection.jsx`, and workspace photos at the top of `hooked/src/pages/About.jsx`.

### Look and feel
- The design is a crochet pattern book: colours and fonts are tokens at the top of `hooked/src/index.css`; the self-crocheting granny square on the home page is `components/GrannySquare.jsx` with its pattern text in `lib/granny.js`.

### Shipping & delivery (a section of the About page, `/about#shipping`; old `/shipping` links redirect there)
- Making time ("about 2 weeks") is set at the top of `hooked/src/components/ShippingInfo.jsx`. Shipping prices are read from the `countries` table, so the page always matches checkout.
- Faster delivery costs extra and is arranged by hand: customers put their date in the order notes or message on Instagram, and you confirm the price.

### Scroll animations
- `hooked/src/components/ScrollReveal.jsx` animates content on every storefront page as it scrolls into view (cards and list items arrive one by one; section headings get a running-stitch underline). Pages don't need to opt in. Add `data-no-reveal` to an element to skip it. Turned off for visitors who ask their device for reduced motion.

### Social links
- Set in `hooked/src/lib/social.js`. An icon only shows in the footer once its link is filled in.

### Admin dashboard (`/admin`)
- Dashboard stats, order management (status updates), custom order request tracking, product CRUD
- Fully separate JWT auth from customer accounts

### Crochet motifs
- A small shared icon library (`hooked/src/components/CrochetMotifs.jsx`) - scissors, crochet hook, yarn ball, stitch marks, a "snip" divider - reused across the navbar, hero, section dividers, footer, and custom order page instead of one-off icons, so the handmade feel stays consistent site-wide.

## Environment variables (backend)

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string |
| `JWT_SECRET` | Signs both admin and customer tokens (they're namespaced separately internally) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Seeds your first admin login (password at least 12 characters). Re-seeding never changes an existing admin's password unless `ADMIN_RESET_PASSWORD=true` |
| `CORS_ORIGIN` | Comma-separated list of allowed frontend origins |
| `FRONTEND_URL` | Where links in emails point (defaults to the first `CORS_ORIGIN`) |
| `NODE_ENV` | Set to `production` when deployed |
| `EASYPAISA_ACCOUNT_TITLE` / `EASYPAISA_NUMBER` | Turns on Easypaisa payments (Pakistan; change with `EASYPAISA_COUNTRIES`) |
| `BANK_ACCOUNT_TITLE` / `BANK_NAME` / `BANK_IBAN` / `BANK_ACCOUNT_NUMBER` / `BANK_NOTES` | Turns on bank transfer |
| `PAYMENT_WINDOW_HOURS` | Hours to pay before an unpaid order is released (default 48) |
| `SMTP_USER` / `SMTP_PASS` / `EMAIL_FROM` | Send emails from a Gmail account (SMTP_PASS is a Google app password). Or `RESEND_API_KEY` if you have a domain. Blank = emails only printed to the console |
| `ADMIN_NOTIFY_EMAIL` | Where "customer says they paid" alerts go (defaults to `ADMIN_EMAIL`) |

## How the pieces fit together

```
Storefront (React, Vercel)
  Delivery price          → /api/currency/countries (Pakistan only)
  /shop, /product/:id     → /api/products, /api/categories
  /cart, checkout          → /api/cart, /api/payment-methods, /api/orders (COD, Easypaisa, bank transfer)
  /order/:id                → /api/orders/:id, /api/orders/:id/payment-claim
  /login, /signup, /account → /api/customers/*
  /custom                    → /api/custom-orders
  /admin/*  (separate auth)  → /api/admin/*, /api/orders, /api/products, /api/custom-orders
        ↓
Express API (Railway)
        ↓
PostgreSQL (Railway) - products, categories, customers, addresses, carts, orders,
                        custom_orders, currency_rates, countries, admins
```

- Orders snapshot the product name/price at time of purchase (`order_items`), so later price or product edits don't rewrite order history.
- `display_currency` + `display_total` on each order are a snapshot too - even if you update exchange rates later, past receipts stay accurate to what the customer actually saw.
- Product deletion is a soft delete (`is_active = false`) so past orders keep valid references.

## Deploying

- **Frontend → Vercel**: point it at `hooked/`, set `VITE_API_URL` to your deployed backend's `/api` URL.
- **Backend → Railway**: deploy `hooked-backend/`, attach a Railway Postgres addon, set `DATABASE_URL` to Railway's connection string, `PGSSL=true`, `NODE_ENV=production`, `CORS_ORIGIN` to your Vercel domain, `JWT_SECRET`, `ADMIN_EMAIL` / `ADMIN_PASSWORD`, and your Easypaisa / bank / email settings (see `.env.example`). Database migrations run automatically every time the backend starts (`npm start`). Run `npm run seed && npm run seed:currency` once via Railway's shell on a fresh database.

## Honest gaps / next steps

- **Payments are checked by hand**: you confirm each Easypaisa / bank payment yourself. Once order volume grows, Easypaisa's merchant API (or a gateway) can confirm payments automatically - that needs a merchant account first.
- **Emails need switching on**: add a Gmail app password (see `.env.example`), then run `npm run email:test`.
- **Guest carts aren't tied to an owner**: anyone holding a cart's id can change it. The ids are random UUIDs, so this only matters if one leaks.
- **Admin dashboard is not yet a separate deployable app** - it currently lives at `/admin` inside the same storefront React app. If you want it on its own subdomain (e.g. `admin.hookedcrochet.com`) as originally planned, that's a follow-up: splitting it into its own Vite project is straightforward since the admin pages are already self-contained.
- **No password reset flow** for customer accounts yet.
