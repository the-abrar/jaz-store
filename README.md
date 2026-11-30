# JAz Store

Full-stack e-commerce platform (Next.js + NestJS + PostgreSQL). Browse products, manage cart, checkout with Cash on Delivery or demo card, and run seller/admin dashboards.

## Badges

![CI](https://img.shields.io/github/actions/workflow/status/jabir/jaz-store/ci.yml?branch=phase5-seo&label=CI)
![License](https://img.shields.io/github/license/jabir/jaz-store)

## Live demo

Placeholder — deploy the API + Postgres (Railway/Render) and the web app (Vercel), then link here:

- Web: `https://jaz-store.vercel.app` (not deployed yet)
- API: `https://jaz-store-api.up.railway.app` (not deployed yet)

## Screenshots

| File                                                              | Page                                         |
| ----------------------------------------------------------------- | -------------------------------------------- |
| `docs/screens/01-home.png`                                        | Home (`/`)                                   |
| `docs/screens/02-products.png`                                    | Product listing (`/products`)                |
| `docs/screens/03-ai-claude-code-pixel-doll.png`                   | AI assistant chat                            |
| `docs/screens/04-atuman-smart-desktop-clock.png`                  | Product detail — AtuMan Smart Desktop Clock (`/products/[slug]`) |
| `docs/screens/05-classic-lace-up-sports-gym-canvas-shoes.png`     | Product detail — Classic Lace-Up Sports Gym Canvas Shoes (`/products/[slug]`) |
| `docs/screens/06-seller-overview.png`                             | Seller dashboard (`/seller/overview`)        |
| `docs/screens/07-seller-products.png`                             | Seller products (`/seller/products`)         |
| `docs/screens/08-orders.png`                                      | My orders (`/orders`)                        |
| `docs/screens/09-earnings.png`                                    | Seller earnings                              |
| `docs/screens/10-store-setting.png`                               | Store settings                               |
| `docs/screens/11-admin-overview.png`                              | Admin dashboard (`/admin/overview`)          |
| `docs/screens/12-users.png`                                       | Users (`/admin/users`)                       |
| `docs/screens/13-reports.png`                                     | Reports                                      |

## Features by role

**Buyer**

- Browse/search products with filters (category, price, stock, sort)
- Product variants, bulk offers, reviews (with images, helpful votes, seller reply)
- Guest cart persisted in localStorage, merges on login/register
- Addresses, COD and demo-card checkout, order tracking, refund requests
- Wishlist, notifications, AI assistant (keyword fallback, rate limited)

**Seller**

- Apply for seller account (pending → approved/rejected/suspended by admin)
- Manage own products (create, edit, upload images, variants, bulk offers)
- View own orders, update fulfillment status + tracking number
- Earnings, store settings, reply to reviews

**Admin**

- Platform overview (GMV, users, orders, active/pending sellers)
- Users: list, change role, ban/unban (cannot ban self)
- Sellers: approve/reject/suspend applications
- Products/categories/coupons: full CRUD
- Orders: status change with history, cancel restores stock
- Refunds: approve/reject (restores stock)
- Reports: sales by day/week/month, revenue by category, top products/sellers, CSV export
- Audit log: actor, action, entity, time, metadata

## Architecture

```mermaid
graph TD
    Browser[Browser / Next.js Web] -->|HTTP + cookies| API[NestJS API :4000]
    API -->|JWT access + refresh (HttpOnly cookies)| Session[Auth sessions]
    API --> PG[(PostgreSQL)]
    API --> Upload[(Local disk / Cloudinary)]
    API --> Mail[(Resend / console stub)]
    subgraph Web (Next.js App Router)
      Storefront[Storefront: /, /products, /cart, /checkout]
      SellerDash[Seller dashboard: /seller/*]
      AdminDash[Admin dashboard: /admin/*]
      AI[AI assistant chat]
    end
    subgraph API (NestJS)
      Auth[Auth: register/login/logout/refresh/me]
      Catalog[Catalog: products, categories]
      Commerce[Commerce: cart, orders, checkout, coupons]
      Seller[Seller: profile, earnings]
      Support[Support: reviews, refunds, notifications, audit-log]
    end
```

## Database ER diagram

Derived from `api/prisma/schema.prisma` (no invented models).

```mermaid
erDiagram
    User ||--o{ Address : owns
    User ||--|| Cart : owns
    User ||--o{ Order : places
    User ||--o{ Review : writes
    User ||--o{ Product : sells
    User ||--o{ RefreshToken : has
    User ||--o{ Wishlist : owns
    User ||--o{ SellerProfile : has
    User ||--o{ Refund : requests
    User }|--|| User : handles (RefundHandler)
    User ||--o{ AuditLog : acts as actor
    User ||--o{ Notification : receives

    RefreshToken }o--|| User : belongs to

    Category ||--o{ Product : contains

    Product ||--o{ ProductImage : has
    Product ||--o{ ProductVariant : defines
    Product ||--o{ ProductBulkOffer : offers
    Product ||--o{ Review : receives
    Product ||--o{ OrderItem : ordered in
    Product ||--o{ CartItem : added to
    Product ||--o{ WishlistItem : wished in

    Cart ||--o{ CartItem : contains

    Order ||--o{ OrderItem : includes
    Order ||--o{ OrderStatusHistory : tracks
    Order ||--o{ Refund : refunded

    Wishlist ||--o{ WishlistItem : contains

    Review ||--o{ ReviewImage : has images

    Coupon ||--o{ Order : applied to

    SellerProfile }o--|| User : profile of
```

Models (from `api/prisma/schema.prisma`): `User`, `RefreshToken`, `Category`, `Product`, `ProductVariant`, `ProductBulkOffer`, `ProductImage`, `Cart`, `CartItem`, `Address`, `Order`, `OrderStatusHistory`, `OrderItem`, `Wishlist`, `WishlistItem`, `Review`, `ReviewImage`, `Coupon`, `SellerProfile`, `Refund`, `AuditLog`, `Notification`, `Role` enum (`BUYER` / `SELLER` / `ADMIN`).

## Tech stack

- **Web:** Next.js 15 (App Router), React 19, Tailwind CSS, TypeScript, Framer Motion, Recharts, Vitest + @testing-library/react, Playwright (E2E), `@fontsource-variable/plus-jakarta-sans`
- **API:** NestJS, TypeScript, Prisma ORM, PostgreSQL, class-validator/zod, JWT (access + refresh), bcryptjs, rate-limiter-flexible, multer + Cloudinary SDK, helmet, cookie-parser
- **Infra:** Docker, docker-compose, GitHub Actions (CI), Vercel (web), Railway/Render (api + Postgres)

## Local setup

1. Install PostgreSQL 16 (e.g. `postgresql-x64-16` on Windows) and start it (`sc start postgresql-x64-16`).
2. Create database `jaz_store` (and `jaz_store_test` for tests).
3. Copy env files and fill values:
   - `cp .env.example .env`
   - `cp api/.env.example api/.env`
   - `cp api/.env.test.example api/.env.test`
   - `cp web/.env.example web/.env` (create `web/.env.example` first — see below)
4. Install deps: `pnpm install`
5. Generate Prisma client: `pnpm db:generate`
6. Run migrations: `pnpm db:migrate` (`prisma migrate deploy`, additive, never resets dev DB)
7. Seed: `pnpm db:seed` (`tsx prisma/seed.ts`, idempotent)
8. Start dev servers: `pnpm dev` (API :4000, Web :3000)

Demo accounts (see "Demo accounts" below) are created by the seed.

## Environment variables

### Root `.env`

| Variable              | Example                                                 | Notes                                            |
| --------------------- | ------------------------------------------------------- | ------------------------------------------------ |
| API_PORT              | 4000                                                    | API port                                         |
| API_URL               | http://localhost:4000                                   | API base URL                                     |
| NEXT_PUBLIC_API_URL   | http://localhost:4000                                   | Browser-visible API URL                          |
| NEXT_PUBLIC_APP_URL   | http://localhost:3000                                   | Browser-visible app URL                          |
| DATABASE_URL          | postgresql://postgres:password@localhost:5432/jaz_store | Dev database                                     |
| STORAGE_PROVIDER      | local                                                   | `local` (default) or `cloudinary`                |
| CLOUDINARY_CLOUD_NAME | your_cloud_name                                         | Cloudinary — only if STORAGE_PROVIDER=cloudinary |
| CLOUDINARY_API_KEY    | your_api_key                                            | Cloudinary secret — never commit                 |
| CLOUDINARY_API_SECRET | your_api_secret                                         | Cloudinary secret — never commit                 |

### api/.env

| Variable               | Example                                                               | Notes                           |
| ---------------------- | --------------------------------------------------------------------- | ------------------------------- |
| PORT                   | 4000                                                                  | API port                        |
| HOST                   | 0.0.0.0                                                               | Bind address                    |
| NODE_ENV               | development                                                           | development / test / production |
| API_URL                | http://localhost:4000                                                 |                                 |
| WEB_URL                | http://localhost:3000                                                 |                                 |
| CORS_ORIGIN            | http://localhost:3000                                                 | Allowed web origin              |
| DATABASE_URL           | postgresql://postgres:password@localhost:5432/jaz_store?schema=public |                                 |
| JWT_ACCESS_SECRET      | change-me-access-secret-min-32-chars                                  | ≥32 chars, random               |
| JWT_REFRESH_SECRET     | change-me-refresh-secret-min-32-chars                                 | ≥32 chars, random               |
| JWT_ACCESS_EXPIRES_IN  | 15m                                                                   |                                 |
| JWT_REFRESH_EXPIRES_IN | 7d                                                                    |                                 |
| BCRYPT_SALT_ROUNDS     | 12                                                                    | 4 in test                       |
| COOKIE_SAME_SITE       | lax                                                                   | production: none (with Secure)  |
| COOKIE_SECURE          | false                                                                 | production: true                |
| COOKIE_DOMAIN          |                                                                       | empty in dev                    |

### api/.env.test

Same as api/.env plus `TEST_DATABASE_URL` pointing at the test database and `NODE_ENV=test`.

### web/.env (create from web/.env.example)

| Variable            | Example               | Notes                         |
| ------------------- | --------------------- | ----------------------------- |
| NEXT_PUBLIC_API_URL | http://localhost:4000 | Must be public (NEXT_PUBLIC_) |
| NEXT_PUBLIC_APP_URL | http://localhost:3000 | Must be public                |

All secrets go only in `.env` / `api/.env`, never committed. See `.env.example` files for commented documentation.

## Demo accounts (DEMO ONLY — do not use real passwords)

Created by `pnpm db:seed`. All labelled DEMO ONLY.

| Role               | Email             | Password   |
| ------------------ | ----------------- | ---------- |
| Admin              | admin@jaz.store   | Admin123!  |
| Seller 1           | seller1@jaz.store | Seller123! |
| Seller 2           | seller2@jaz.store | Seller123! |
| Seller 3 (pending) | seller3@jaz.store | Seller123! |
| Buyer 1            | buyer1@jaz.store  | Buyer123!  |
| Buyer 2            | buyer2@jaz.store  | Buyer123!  |

Demo card numbers (checkout testing, demo card provider):

- `4242 4242 4242 4242` → success
- `4000 0000 0000 0002` → decline

## Tests

- `pnpm test` — API (Jest) + Web (Vitest) unit tests
- `pnpm test:api` — API only
- `pnpm test:web` — Web only
- `pnpm test:e2e` — Playwright E2E (requires `pnpm dev` running; `tests/e2e/checkout.spec.ts`)

Current: `pnpm test` → 80 passed, 0 failed (API 66 + Web 14).

## API overview

Base URL: `http://localhost:4000`. Routes (from the controllers):

**Auth** (`auth.controller.ts`)

- `POST /auth/register` (public, rate limit 10/60s)
- `POST /auth/login` (public, rate limit 10/60s)
- `POST /auth/logout`
- `POST /auth/refresh` (public, rate limit 10/60s)
- `GET /auth/me` (guarded)

**Catalog**

- `GET /products/suggest` (public)
- `GET /products` (public; query: seller, category, search, featured, inStock, min/maxPrice, sort, page, limit)
- `GET /products/slug/:slug` (public)
- `GET /products/:id` (public)
- `POST /products` (seller/admin)
- `PATCH /products/:id`
- `DELETE /products/:id`
- `GET /categories` (public; `?slug=` for single)
- `GET /categories/slug/:slug` (public)
- `GET /categories/:id` (public)
- `POST /categories` (admin)
- `PATCH /categories/:id` (admin)
- `DELETE /categories/:id` (admin)

**Commerce**

- `GET /orders` (guarded)
- `GET /orders/:id` (guarded)
- `DELETE /orders/:id` (guarded — cancel)
- `PATCH /orders/items/:id/fulfillment` (guarded — seller)
- `PATCH /orders/:id/status` (admin)
- `GET /cart` (guarded)
- `POST /cart/items` (guarded)
- `PATCH /cart/items/:id` (guarded)
- `DELETE /cart/items/:id` (guarded)
- `DELETE /cart` (guarded)
- `POST /cart/merge` (guarded — guest cart merge)
- `POST /checkout/coupon/validate` (guarded, rate limited)
- `POST /checkout/order` (guarded, rate limited — COD / demo card)

**Seller**

- `POST /seller-profile/apply` (seller/admin)
- `GET /seller-profile/me` (seller/admin)
- `GET /seller-profile/can-sell` (seller/admin)
- `PATCH /seller-profile/me` (seller/admin)
- `GET /seller-profile/slug/:slug` (public)
- `GET /seller-profile/products` (seller/admin)
- `GET /seller-profile/earnings` (seller/admin)
- `GET /seller-profile` (admin — all)
- `PATCH /seller-profile/:id/review` (admin — approve/reject/suspend)

**Users (admin only)**

- `GET /users/me`, `PATCH /users/me`
- `GET /users`, `GET /users/:id`
- `PATCH /users/:id/role`, `PATCH /users/:id/ban`, `PATCH /users/:id/unban`

**Wishlist** (guarded)

- `GET /wishlist`, `POST /wishlist/items/:productId`, `DELETE /wishlist/items/:productId`, `GET /wishlist/check/:productId`

**Uploads** (guarded)

- `POST /upload/product`, `/upload/logo` (seller/admin); `/upload/review`, `/upload/avatar` (guarded)
- `DELETE /upload/product/:filename`, `/upload/logo/:filename` (seller/admin); `/upload/review/:filename`, `/upload/avatar/:filename` (guarded)

**Reviews**

- `GET /reviews/product/:productId`
- `POST /reviews` (guarded), `POST /reviews/:id/reply` (seller), `PATCH /reviews/:id/hide` (admin), `POST /reviews/:id/helpful` (guarded), `DELETE /reviews/:id` (guarded)

**Refunds**

- `POST /refunds` (guarded), `GET /refunds` (admin), `PATCH /refunds/:id` (admin)

**Notifications** (guarded)

- `GET /notifications`, `GET /notifications/unread-count`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`

**Reports** (admin)

- `GET /reports?dateFrom=&dateTo=`

**AI assistant**

- `POST /assistant/chat` (guarded, rate limit 20/3600s, max 500 chars)

## Security notes

- JWT access (15m) + refresh (7d) in HttpOnly cookies; refresh rotation with reuse detection (reused refresh token revokes the whole family)
- Account lockout after repeated failed logins (`failedLoginAttempts`, `lockoutUntil`)
- Rate limits on auth, checkout, coupon validation, assistant chat
- Role guards (`@Roles`) on buyer/seller/admin endpoints; cross-user order/address/cart access returns 404
- Validation via class-validator/zod DTOs; unknown fields and oversized payloads rejected
- Upload validation: MIME type + magic-byte check (`.exe` rejected), 5 MB cap, random filenames
- Passwords hashed with bcrypt (12 rounds, 4 in test); demo passwords labelled DEMO ONLY
- CORS restricted to `CORS_ORIGIN`; cookies `secure`/`sameSite` in production

## Payments note

- Cash on Delivery (COD) — always available
- Demo card payment — test provider (4242… success, 4000… decline)
- PayHere sandbox — pluggable provider stub (Sri Lanka-focused)
- Stripe — pluggable provider stub; **Stripe is not available for Sri Lankan accounts**, so it is disabled by default
- Providers selected via env; gateways disabled unless configured

## Image storage note

- `STORAGE_PROVIDER=local` (default): writes to `uploads/products/` on disk, good for development
- `STORAGE_PROVIDER=cloudinary`: uploads to Cloudinary via `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, good for Railway/Render (ephemeral disk)
- Same validation (MIME + magic bytes, 5 MB, random names) before any upload; product, review, logo, avatar uploads all go through `UploadService`

## AI assistant note

- Keyword-based fallback when no AI key configured
- Rate limited (20 requests/hour), max 500 characters per message
- No personal data sent; only the user's message is passed to the provider

## Roadmap

- Guest cart localStorage merge → frontend integration (API endpoint exists)
- Seller earnings/settings pages, admin users/sellers/products/categories/orders/coupons/refunds/reports/audit-log UI pages
- `/stores/[slug]` store page
- Refund request UI from order page
- Resend email integration (currently console stub)
- PayHere/Stripe live gateways
- CSV export for reports
- Lighthouse: Performance ≥90, Accessibility ≥95

## Deployment

See `docs/DEPLOY.md` for copy-paste deploy steps covering:

- Cloudinary account (cloud name, API key, API secret; `STORAGE_PROVIDER=cloudinary`)
- Railway (new project, PostgreSQL plugin, API service from the GitHub repo, exact build/start commands, variable table, running `migrate:deploy` and `seed:demo` once with `ALLOW_DEMO_SEED=true` then removing it)
- Vercel (import repo, root directory `web`, variables `API_URL` and the others)
- Order of operations (database → API → web → set `CORS_ORIGINS` to the Vercel URL and redeploy the API)
- Smoke-test checklist (health, register, login, product list, add to cart, checkout COD, seller upload, admin dashboard)
- Troubleshooting (CORS error, cookie not set, migration failed, 502, images not showing, free tier sleeping)

No secrets are stored in the docs — only variable names and where each value comes from.

## License

MIT. See `LICENSE`.
