# Verdura — Full-Stack Grocery E-Commerce

A production-grade grocery storefront + live admin panel, built for the Khizex Full-Stack Internship 1-week challenge.

**Stack:** Next.js 14 (App Router) · strict TypeScript (zero `any`) · Prisma · PostgreSQL (Supabase) · Supabase Realtime · Stripe Checkout (test mode) · Nodemailer · Tailwind CSS · Framer Motion · React Three Fiber · Vitest

---

## 1. Quick start (local)

```bash
git clone <your-repo-url> && cd verdura
npm install
cp .env.example .env        # fill in the values (names documented below — never commit .env)
npx prisma db push          # creates tables using DIRECT_URL
npm run db:seed             # seeds categories, 16 products, and an admin user
npm run dev                 # http://localhost:3000
```

Seeded admin login: `admin@verdura.test` / `Admin!2345` (change it after first deploy).
Stripe test card: `4242 4242 4242 4242`, any future expiry, any CVC.

Run checks:

```bash
npm run typecheck   # strict TS, zero any
npm test            # unit tests for stock decrement + totals
```

## 2. Environment variables

All secrets live in environment variables — nothing is hardcoded, `.env` is git-ignored, and `.env.example` documents every name. Values needed:

| Name | Purpose |
|---|---|
| `DATABASE_URL` | Supabase **transaction pooler** URL (port 6543) with `?pgbouncer=true&connection_limit=5` |
| `DIRECT_URL` | Direct Postgres URL (port 5432) — used only by Prisma migrations/`db push` |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Realtime subscription for the live admin dashboard |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Test-mode payments + signed webhooks |
| `SMTP_HOST/PORT/USER/PASS`, `EMAIL_FROM` | Transactional email (any test SMTP, e.g. Mailtrap). Unset → emails log to console |
| `NEXT_PUBLIC_APP_URL` | Absolute base URL for Stripe redirects and reset links |
| `SESSION_SECRET` | Reserved for future signed-value use; sessions are DB-backed random tokens |

## 3. Architecture

```
src/
  app/            UI pages (server components) + app/api/* route handlers (thin controllers)
  services/       Business logic: catalog queries, cart, order placement, stock reservation
  lib/            Cross-cutting: prisma client, auth/sessions, zod schemas, money math,
                  rate limiting, stripe, email, error envelope
  components/     Client components (cart context, 3D scenes, admin dashboard, forms)
prisma/           Schema + seed
tests/            Vitest unit tests for the risky paths
```

Separation of concerns: route handlers do **validate → authorize → call a service → shape the response**; all Prisma access for orders/cart/catalog lives in `src/services`; all runtime validation schemas live in one place (`lib/validation.ts`); money math lives in one place (`lib/money.ts`) and is computed **server-side from DB prices** — the client never sends a price.

## 4. Concurrency & stock safety (how overselling is impossible)

The classic race is *read stock → check in app code → write*. Two requests can both read `stock = 1`, both pass the check, and both decrement — overselling. Verdura never does that read-check-write dance.

**Atomic conditional decrement.** Order placement (`src/services/orders.ts → reserveStock`) issues, per line item:

```sql
UPDATE "Product" SET stock = stock - $qty WHERE id = $id AND stock >= $qty;
```

(via Prisma `updateMany({ where: { id, stock: { gte: qty } }, data: { stock: { decrement: qty } } })`). Postgres row-locks the product while one transaction decrements; a racing transaction then re-evaluates the `WHERE` clause against the *new* value and simply matches zero rows. The service treats `count === 0` as "sold out" and throws, which **rolls back the surrounding `prisma.$transaction`** — including decrements already applied to other lines and the order row itself. So under hundreds of simultaneous attempts on the last few units: exactly `stock` units are sold, stock never goes negative, and losers get a clean 409 with a human message, not a silent oversell.

This is unit-tested in `tests/stock.test.ts`, including a 20-buyers-race-for-5-units case, by injecting a fake transaction client through the small `StockTx` interface the service depends on.

**Payment lifecycle without overselling or stranded stock.** Stock is reserved *at order creation* (status `PENDING`), before redirecting to Stripe. If payment succeeds, the `checkout.session.completed` webhook flips the order to `CONFIRMED` and emails the customer. If the customer abandons payment, the Checkout Session expires (30 min) and `checkout.session.expired` triggers `cancelAndRestock`, which atomically returns the units and marks the order `CANCELLED`.

**Idempotent webhooks.** Stripe retries deliveries. Every event id is inserted into `WebhookEvent` (primary key) *before* processing; a duplicate delivery hits the unique constraint (`P2002`) and is acknowledged without reprocessing — the same payment can never be handled twice. `cancelAndRestock` is additionally guarded by a status check (`only if still PENDING`), so it's idempotent on its own.

**Two admins editing at once.** Product edits are single-row atomic `UPDATE`s (last-write-wins on scalar fields, which is acceptable for this domain), and **bulk stock adjustments use atomic increments/decrements**, never absolute writes computed from a stale read — so a concurrent customer purchase between an admin's page load and their "+24 delivery arrived" click is not lost.

## 5. Connection pooling (how it's sized, and why)

Serverless functions scale horizontally: every concurrent invocation could open its own Postgres connections and exhaust the server (Supabase's free-tier direct limit is ~60). Two layers prevent that:

1. **PgBouncer in front of Postgres.** `DATABASE_URL` points at Supabase's transaction-mode pooler (port 6543, `?pgbouncer=true`). Thousands of client connections multiplex over a small set of real Postgres connections.
2. **Per-instance cap in Prisma.** `connection_limit=5` in the URL caps each warm serverless instance at 5 connections, and `lib/db.ts` reuses a single `PrismaClient` per instance (the `globalThis` singleton pattern) instead of instantiating per request. Sizing: with Vercel typically keeping a handful of warm instances for this traffic class, worst-case connections ≈ instances × 5, comfortably inside PgBouncer's budget, while 5 is still enough parallelism per instance for a page's queries. `DIRECT_URL` (non-pooled) is used only for schema pushes, since PgBouncer's transaction mode doesn't support the prepared statements Prisma migrations need.

## 6. Real-time admin dashboard (how live sync works)

`/admin` renders server-side with current data, then `components/LiveDashboard.tsx` subscribes over a WebSocket to **Supabase Realtime `postgres_changes`** on the `"Order"` and `"Product"` tables:

- `INSERT` on `Order` → the order slides into "Incoming orders" and today's counters tick up.
- `UPDATE` on `Product` → the stock row flashes and re-renders with the new count as customers buy.
- Threshold crossing (`stock` drops from above `lowStockAt` to at/below it) → an inline low-stock alert fires instantly.

Because the events come from the database's replication stream (WAL), *any* writer — checkout, webhook restock, another admin's bulk adjustment — updates the dashboard, with no app-level event bus to forget to call. If the socket can't connect, the board shows "reconnecting" and degrades to a 10-second refresh, so it's never silently stale.

**One-time setup in Supabase** (SQL editor) after `prisma db push`:

```sql
alter publication supabase_realtime add table "Order";
alter publication supabase_realtime add table "Product";
```

## 7. Security

- **Input validation:** every mutation endpoint parses its body/query with **Zod** (`lib/validation.ts`); failures return a structured 400. Nothing from the client is trusted — prices and totals are recomputed server-side.
- **Injection:** 100% of database access goes through Prisma's parameterized query engine; there is no string-built SQL anywhere. Output is rendered through React's default escaping (no `dangerouslySetInnerHTML`), covering XSS.
- **Passwords:** bcrypt with cost 12; never stored or logged in plaintext. Login/signup return identical errors for unknown-email vs wrong-password (no account enumeration).
- **Sessions:** 32-byte random tokens, stored **hashed (SHA-256)** in the DB, delivered as `httpOnly`, `secure` (in prod), `sameSite=lax` cookies with a 7-day expiry. Password reset uses single-use, 30-minute hashed tokens and revokes all sessions on success.
- **Authorization:** every admin API route calls `requireRole("ADMIN")` server-side and the admin layout re-checks on the server; the middleware redirect is UX only, never the security boundary. Order pages verify ownership (`order.userId === user.id`) — no IDOR.
- **Rate limiting:** login, signup, reset, and checkout are rate limited per IP (`lib/ratelimit.ts`). It's an in-memory fixed window — per instance by design; the swap-in for multi-region production is Upstash Redis (documented tradeoff).
- **Payments:** Stripe-hosted Checkout — raw card data never touches this server or database. Webhooks are signature-verified.
- **Secrets:** only in env vars; `.env` git-ignored; `.env.example` ships names with placeholders.
- **Headers:** `X-Frame-Options`, `nosniff`, referrer and permissions policies set globally in `next.config.mjs`.

## 8. UI/UX & 3D

Custom identity ("market-crate" direction): Fraunces display serif + Sora body + IBM Plex Mono for price tags, on a pine/moss/mandarin palette — no default framework styling. Micro-interactions and scroll reveals via Framer Motion, with `prefers-reduced-motion` respected globally (CSS kill-switch + `useReducedMotion` in every animated component).

3D (React Three Fiber, primitives only — no downloaded models, so nothing to lazy-fetch or decompress):

1. **Homepage hero** — floating produce forms that ease toward the pointer.
2. **Product detail viewer** — a drag-to-rotate 3D market crate themed by category.
3. **Empty-cart state** — a bobbing wireframe basket instead of a static icon.
4. **Category cards** — pointer-tracked 3D tilt (Framer Motion springs).

All scenes are `next/dynamic` client-only (never block SSR/first paint), cap device pixel ratio at 1.5, and detect WebGL up front — unsupported devices get a static gradient fallback. Checkout and forms are deliberately 3D-free.

Craft details: skeleton loaders (`loading.tsx`, cart), custom 404 ("Aisle not found"), custom empty states for search/cart/orders, friendly error copy everywhere (the API never leaks stack traces), fully responsive grid down to mobile.

## 9. Deployment (Vercel + Supabase)

1. **Supabase:** create a project → copy the pooler URL (6543) into `DATABASE_URL`, direct URL (5432) into `DIRECT_URL`, and the project URL + anon key into the `NEXT_PUBLIC_SUPABASE_*` vars. Run `npx prisma db push && npm run db:seed`, then run the two `alter publication` lines from §6.
2. **Stripe:** grab test-mode keys → set `STRIPE_SECRET_KEY`. Add a webhook endpoint `https://<your-domain>/api/webhooks/stripe` for events `checkout.session.completed` and `checkout.session.expired` → set `STRIPE_WEBHOOK_SECRET`. (Locally: `stripe listen --forward-to localhost:3000/api/webhooks/stripe`.)
3. **Vercel:** import the repo, add every env var from §2 (set `NEXT_PUBLIC_APP_URL` to the deployed URL), deploy. Build runs `prisma generate && next build`.
4. Smoke-test the checklist in the assignment §6 against the live URL.

## 10. Testing

`npm test` runs Vitest unit tests over the risky paths: the concurrency-safe stock reservation (including a simultaneous-buyers race and multi-line rollback) and the money math (tax rounding, free-delivery threshold, empty cart). The reservation logic depends on a narrow `StockTx` interface rather than the concrete Prisma client precisely so this behaviour is testable without a database.

## 11. Tradeoffs & next steps (submission note)

- Rate limiting is in-memory per serverless instance — fine at this scale, would move to Upstash Redis for multi-instance correctness.
- Realtime uses the Supabase anon key with RLS off on broadcast tables; hardening step is enabling RLS with an authenticated-admin policy (or moving to a private broadcast channel).
- Admin order-status changes reach the customer on their next page load of the tracking page; a customer-side Realtime subscription would make tracking live too.
- Product images are curated URLs; a real deployment would add direct upload (Supabase Storage) with server-side type/size validation.
- With more time: reviews & ratings, Google social login, an analytics chart, and Playwright end-to-end tests of the checkout flow.
