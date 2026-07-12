# Backend Phase — Upgrading from the Frontend-Only Repo

This codebase is the backend phase of Verdura. Same UI, same design system —
but the localStorage mock layer is replaced by a real backend. Copy these files
over your existing frontend repo (or replace the repo contents with this
folder, keeping your existing `.git` directory so history is preserved).

## What changed vs. the frontend phase

REMOVED (mock layer, no longer needed):
- src/lib/store.ts        -> replaced by Prisma + API routes
- src/lib/hooks.ts        -> replaced by server components + API fetches
- src/lib/catalogQuery.ts -> replaced by src/services/catalog.ts (DB queries)
- src/lib/slots.ts        -> merged into src/lib/validation.ts
- src/data/catalog.ts     -> replaced by prisma/seed.ts (DB seed)

ADDED (the backend):
- prisma/schema.prisma, prisma/seed.ts     data model + seed (admin user, categories, 16 products)
- src/app/api/**                           REST routes: auth, products, cart, checkout, Stripe webhook, admin
- src/services/                            business logic: catalog, cart, orders, atomic stock reservation
- src/lib/db.ts                            PrismaClient singleton (pooled)
- src/lib/auth.ts, password.ts             session auth (hashed tokens, bcrypt-12 passwords)
- src/lib/validation.ts                    Zod schemas for every mutation (server-side, authoritative)
- src/lib/stripe.ts, email.ts              test-mode payments, confirmation/reset emails
- src/lib/ratelimit.ts, api.ts             rate limiting + consistent error envelope
- src/lib/supabase-browser.ts              Realtime client for the live admin dashboard
- src/middleware.ts                        redirect gate for /admin, /account, /checkout
- tests/stock.test.ts                      concurrency tests (race of 20 buyers for 5 units)

CHANGED (frontend now talks to the backend):
- layout.tsx reads the session server-side; Navbar receives the real user
- CartProvider syncs to the DB for signed-in users and merges the guest cart at login
- Home / listing / detail pages are server components querying the DB
- Checkout POSTs to /api/checkout and redirects to Stripe's hosted test payment page
- Admin dashboard subscribes to Supabase Realtime instead of localStorage events
- Order tracking + account pages read real orders, with ownership checks

## Suggested commit sequence (keep it incremental)

1. "Add Prisma schema, seed data, and DB client"                    (prisma/, src/lib/db.ts)
2. "Add session auth: signup, login, logout, password reset"        (lib/auth,password,validation + api/auth)
3. "Wire storefront to the database"                                (services/catalog, pages, ProductCard)
4. "Server-side cart with guest-cart merge"                         (services/cart, api/cart, CartProvider)
5. "Concurrency-safe checkout with Stripe test payments + webhooks" (services/orders+stock, api/checkout, api/webhooks, tests)
6. "Realtime admin dashboard, RBAC, rate limiting, emails"          (admin, LiveDashboard, middleware, ratelimit, email)
7. "Backend README: concurrency, pooling, realtime explanations"

## Setup checklist (one-time)

1. Supabase: create a free project. Copy:
   - Transaction pooler URL (port 6543)  -> DATABASE_URL  (append ?pgbouncer=true&connection_limit=5)
   - Direct URL (port 5432)              -> DIRECT_URL
   - Project URL + anon key              -> NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY
2. `cp .env.example .env` and fill it in. NEVER commit .env.
3. `npm install`
4. `npx prisma db push`   (creates tables)
5. `npm run db:seed`      (admin@verdura.test / Admin!2345 + products)
6. In Supabase SQL editor, enable realtime for the dashboard:
   alter publication supabase_realtime add table "Order";
   alter publication supabase_realtime add table "Product";
7. Stripe (test mode): copy the secret key -> STRIPE_SECRET_KEY.
   Local webhooks: install the Stripe CLI, then run in a second terminal:
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   and put the printed whsec_... into STRIPE_WEBHOOK_SECRET.
8. Email (optional locally): Mailtrap SMTP creds into SMTP_*; without them,
   emails print to the server console.
9. `npm run dev` — the full flow now works: checkout redirects to Stripe's
   test page (card 4242 4242 4242 4242), the webhook confirms the order,
   stock decrements atomically, and the admin dashboard updates live.

## Deploying to Vercel

Add every variable from .env.example in Vercel's project settings
(NEXT_PUBLIC_APP_URL = your deployed URL), then add a Stripe webhook endpoint
for https://<your-domain>/api/webhooks/stripe with events
`checkout.session.completed` and `checkout.session.expired`, and put its
signing secret into STRIPE_WEBHOOK_SECRET. Redeploy.
