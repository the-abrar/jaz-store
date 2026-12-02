<div align="center">

<img src="https://capsule-render.vercel.app/api?type=venom&color=0:050816,45:0B3D91,100:2F6BFF&height=240&section=header&text=JAz%20Store&fontSize=80&fontColor=ffffff&animation=twinkling&fontAlignY=40&desc=Multi-vendor%20e-commerce%20%C2%B7%20Next.js%20%C2%B7%20NestJS%20%C2%B7%20PostgreSQL&descAlignY=64&descSize=18" width="100%" alt="JAz Store" />

<a href="https://jaz-store.vercel.app"><img src="https://readme-typing-svg.demolab.com?font=Inter&weight=600&size=22&pause=1100&color=2F6BFF&center=true&vCenter=true&width=760&height=40&lines=3+roles%3A+Buyer+%C2%B7+Seller+%C2%B7+Admin;AI+shopping+assistant+that+knows+who+you+are;JWT+%2B+refresh+rotation+with+reuse+detection;LKR+%C2%B7+USD+display+%C2%B7+COD+%C2%B7+demo+card;103+automated+tests+%C2%B7+TypeScript+end+to+end" alt="typing" /></a>

<br/><br/>

[![Live Demo](https://img.shields.io/badge/%E2%96%B6%20Live%20Demo-open-2F6BFF?style=for-the-badge&logo=vercel&logoColor=white)](https://jaz-store.vercel.app)
[![API Health](https://img.shields.io/badge/API-%2Fhealth-0B3D91?style=for-the-badge&logo=railway&logoColor=white)](https://jaz-storeapi-production-6bed5dc2.up.railway.app/health)

![CI](https://img.shields.io/github/actions/workflow/status/the-abrar/jaz-store/ci.yml?branch=main&label=CI&style=flat-square)
![License](https://img.shields.io/github/license/the-abrar/jaz-store?style=flat-square)
![Tests](https://img.shields.io/badge/tests-103%20passing-22c55e?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white)

<br/>

<img src="https://skillicons.dev/icons?i=nextjs,react,ts,tailwind,nestjs,prisma,postgres,docker,vercel,github&theme=dark" alt="stack" />

</div>

<br/>

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:0B3D91,100:2F6BFF&height=2" width="100%" />

## 🎬 Try it live

<div align="center">

### 👉 [**jaz-store.vercel.app**](https://jaz-store.vercel.app) 👈

Sign in with any demo account below, no sign-up needed.

> The API runs on a free-tier host, so the **first request can take a few seconds** to wake up.

</div>

### 🔑 Demo accounts (demo data only)

| Role | Email | Password | What to try |
|---|---|---|---|
| 🛍 Buyer | buyer1@jaz.store | Buyer123! | Cart, checkout (COD or demo card), orders, AI assistant |
| 🏪 Seller | seller1@jaz.store | Seller123! | Products, orders, earnings, store settings |
| 🛡 Admin | admin@jaz.store | Admin123! | Overview, users, sellers, reports, audit log |
| Buyer 2 / Seller 2 | buyer2@jaz.store / seller2@jaz.store | Buyer123! / Seller123! | |
| Seller 3 (pending) | seller3@jaz.store | Seller123! | Waiting for admin approval |

Demo cards: `4242 4242 4242 4242` succeeds, `4000 0000 0000 0002` declines. **No real money moves.**

## 🖼 Screenshots

<div align="center">

### Storefront

| Home | Products |
|:---:|:---:|
| <img src="docs/screens/01-home.png" alt="Home page" /> | <img src="docs/screens/02-products.png" alt="Product listing with filters" /> |

### Product pages

| Pixel Doll | Smart Desktop Clock | Canvas Shoes |
|:---:|:---:|:---:|
| <img src="docs/screens/03-ai-claude-code-pixel-doll.png" alt="Product page 1" /> | <img src="docs/screens/04-atuman-smart-desktop-clock.png" alt="Product page 2" /> | <img src="docs/screens/05-classic-lace-up-sports-gym-canvas-shoes.png" alt="Product page 3" /> |

### Seller dashboard

| Overview | Products | Orders |
|:---:|:---:|:---:|
| <img src="docs/screens/06-seller-overview.png" alt="Seller overview" /> | <img src="docs/screens/07-seller-products.png" alt="Seller products" /> | <img src="docs/screens/08-orders.png" alt="Seller orders" /> |

| Earnings | Store settings |
|:---:|:---:|
| <img src="docs/screens/09-earnings.png" alt="Seller earnings" /> | <img src="docs/screens/10-store-setting.png" alt="Store settings" /> |

### Admin panel

| Overview | Users | Reports |
|:---:|:---:|:---:|
| <img src="docs/screens/11-admin-overview.png" alt="Admin overview" /> | <img src="docs/screens/12-users.png" alt="User management" /> | <img src="docs/screens/13-reports.png" alt="Reports" /> |

</div>

<img src="https://capsule-render.vercel.app/api?type=rect&color=0:0B3D91,100:2F6BFF&height=2" width="100%" />

## ⚡ At a glance

| | |
|---|---|
| **Roles** | Buyer · Seller (needs admin approval) · Admin |
| **Web** | Next.js 15 App Router, React 19, Tailwind, Framer Motion, Recharts |
| **API** | NestJS 11, Prisma 6, PostgreSQL 16, class-validator |
| **Auth** | JWT access (15m) + httpOnly refresh (7d), rotation, reuse detection, lockout |
| **AI** | Gemini with function calling, role-aware, keyword fallback if the provider is offline |
| **Money** | LKR primary, approximate USD, COD and demo card |
| **Quality** | 28 web + 75 API unit tests, strict TypeScript, ESLint, GitHub Actions CI |

## 🧩 Features by role

<table>
<tr>
<td width="33%" valign="top">

### 🛍 Buyer
- Search and filter (category, price, stock, sort)
- Variants, bulk offers, reviews with images, helpful votes
- Guest cart in localStorage, merged on login
- Addresses, COD or demo card checkout
- Order tracking, refund requests
- Wishlist, notifications
- AI assistant

</td>
<td width="33%" valign="top">

### 🏪 Seller
- Apply, then pending → approved / rejected / suspended
- Create and edit products, upload images, variants, bulk offers
- Own orders, fulfilment status and tracking number
- Earnings and store settings
- Reply to reviews

</td>
<td width="33%" valign="top">

### 🛡 Admin
- Overview: GMV, users, orders, sellers
- Users: change role, ban / unban
- Approve, reject, suspend sellers
- Products, categories, coupons CRUD
- Orders with status history, refunds
- Reports with CSV export
- Audit log

</td>
</tr>
</table>

## 🤖 AI assistant

- Talks first, then recommends. Products come only from a real database search, never invented.
- **Role-aware:** guests are asked to sign in for account actions (with Sign in / Create account buttons); buyers, sellers and admins each get guidance with the real routes (`/orders`, `/seller/products`, `/admin/sellers`).
- Gemini function calling (`searchProducts`, `getCategories`, order status when signed in). If the provider is offline, a keyword fallback answers and says so.
- Rate limited (20 requests/hour), 500 character cap, no personal data sent to the provider.
- Scrollable history, bottom sheet on phones.

## 🏗 Architecture

```mermaid
flowchart LR
    B["Browser"] -->|"HTTPS"| W["Next.js 15 (Vercel)"]
    W -->|"/backend rewrite"| A["NestJS API"]
    A --> P[("PostgreSQL")]
    A --> C["Cloudinary / local disk"]
    A --> G["Gemini API"]
    A --> M["Resend / console stub"]
```

```mermaid
flowchart TB
    subgraph Web["Web - Next.js App Router"]
      S["Storefront: /, /products, /cart, /checkout"]
      SD["Seller: /seller/*"]
      AD["Admin: /admin/*"]
      AI["AI assistant"]
    end
    subgraph Api["API - NestJS"]
      Au["Auth"]
      Ca["Catalog"]
      Co["Commerce: cart, orders, checkout, coupons"]
      Se["Seller: profile, earnings"]
      Su["Support: reviews, refunds, notifications, audit"]
    end
    Web --> Api
```

### Token refresh with reuse detection

```mermaid
sequenceDiagram
    participant U as Browser
    participant A as API
    participant D as Database
    U->>A: Request with expired access token
    A-->>U: 401
    U->>A: POST /auth/refresh (httpOnly cookie)
    A->>D: Check token, mark used, issue new one
    A-->>U: New access + refresh cookie
    Note over A,D: If an old refresh token is replayed, the whole family is revoked
```

## 🗄 Database ER diagram

Derived from `api/prisma/schema.prisma`.

```mermaid
erDiagram
    User ||--o{ Address : owns
    User ||--|| Cart : owns
    User ||--o{ Order : places
    User ||--o{ Review : writes
    User ||--o{ Product : sells
    User ||--o{ RefreshToken : has
    User ||--o| Wishlist : owns
    User ||--o| SellerProfile : has
    User ||--o{ Refund : requests
    User ||--o{ AuditLog : acts
    User ||--o{ Notification : receives
    Category ||--o{ Product : contains
    Product ||--o{ ProductImage : has
    Product ||--o{ ProductVariant : defines
    Product ||--o{ ProductBulkOffer : offers
    Product ||--o{ Review : receives
    Product ||--o{ OrderItem : orderedIn
    Product ||--o{ CartItem : addedTo
    Product ||--o{ WishlistItem : wishedIn
    Cart ||--o{ CartItem : contains
    Order ||--o{ OrderItem : includes
    Order ||--o{ OrderStatusHistory : tracks
    Order ||--o{ Refund : refunded
    Wishlist ||--o{ WishlistItem : contains
    Review ||--o{ ReviewImage : has
    Coupon ||--o{ Order : appliedTo
```

Models: `User`, `RefreshToken`, `Category`, `Product`, `ProductVariant`, `ProductBulkOffer`, `ProductImage`, `Cart`, `CartItem`, `Address`, `Order`, `OrderStatusHistory`, `OrderItem`, `Wishlist`, `WishlistItem`, `Review`, `ReviewImage`, `Coupon`, `SellerProfile`, `Refund`, `AuditLog`, `Notification`, `Role` enum (`BUYER` / `SELLER` / `ADMIN`).

## 🧱 Tech stack

- **Web:** Next.js 15 (App Router), React 19, Tailwind CSS, TypeScript, Framer Motion, Recharts, Vitest + Testing Library, Playwright, Plus Jakarta Sans
- **API:** NestJS, TypeScript, Prisma, PostgreSQL, class-validator / zod, JWT, bcryptjs, rate-limiter-flexible, multer + Cloudinary SDK, helmet, cookie-parser
- **AI:** Google Gemini (function calling) with keyword fallback
- **Infra:** Docker, docker-compose, GitHub Actions, Vercel (web), hosted API + PostgreSQL

## 🚀 Run locally

1. Install PostgreSQL 16 and start it. Create databases `jaz_store` and `jaz_store_test`.
2. Copy the env files:
   - `cp .env.example .env`
   - `cp api/.env.example api/.env`
   - `cp api/.env.test.example api/.env.test`
   - `cp web/.env.example web/.env`
3. `pnpm install`
4. `pnpm db:generate`
5. `pnpm db:migrate` (`prisma migrate deploy`, additive, never resets your dev DB)
6. `pnpm db:seed` (idempotent)
7. `pnpm dev` → API `:4000`, Web `:3000`

## 🧪 Tests

```bash
pnpm test        # API (Jest) + Web (Vitest)
pnpm test:api
pnpm test:web
pnpm test:e2e    # Playwright, needs pnpm dev running
```

Current: **103 passing** (API 75 + Web 28). CI runs install, type check, lint and tests on every push.

<details>
<summary><b>⚙️ Environment variables</b></summary>

<br/>

**Root `.env`**

| Variable | Example | Notes |
|---|---|---|
| API_PORT | 4000 | API port |
| API_URL | http://localhost:4000 | API base URL (server side) |
| NEXT_PUBLIC_API_URL | http://localhost:4000 | Browser-visible API URL |
| NEXT_PUBLIC_APP_URL | http://localhost:3000 | Browser-visible app URL |
| DATABASE_URL | postgresql://postgres:password@localhost:5432/jaz_store | Dev database |
| STORAGE_PROVIDER | local | `local` or `cloudinary` |
| CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET | your_value | Only for cloudinary. Never commit |

**`api/.env`**

| Variable | Example | Notes |
|---|---|---|
| PORT / HOST | 4000 / 0.0.0.0 | Bind address |
| NODE_ENV | development | development, test, production |
| WEB_URL | http://localhost:3000 | |
| CORS_ORIGIN / CORS_ORIGINS | http://localhost:3000 | Allowed web origin |
| DATABASE_URL | postgresql://postgres:password@localhost:5432/jaz_store?schema=public | |
| JWT_ACCESS_SECRET / JWT_REFRESH_SECRET | change-me (32+ chars) | Random |
| JWT_ACCESS_EXPIRES_IN / JWT_REFRESH_EXPIRES_IN | 15m / 7d | |
| BCRYPT_SALT_ROUNDS | 12 | 4 in test |
| COOKIE_SAME_SITE / COOKIE_SECURE / COOKIE_DOMAIN | lax / false / empty | Production: secure true |
| GEMINI_API_KEY (or ASSISTANT_API_KEY) | your_key | Optional. Without it the keyword fallback is used |
| GEMINI_MODEL | gemini-2.5-flash | Optional |

**`web/.env`**

| Variable | Example | Notes |
|---|---|---|
| API_URL | http://localhost:4000 | Server side, used by the `/backend` rewrite |
| NEXT_PUBLIC_API_MODE | proxy | Browser calls `/backend/*` on the same origin |

Secrets live only in `.env` files and are never committed.

</details>

<details>
<summary><b>📡 API overview</b> (click to expand)</summary>

<br/>

Base URL: `http://localhost:4000`

**Auth:** `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `POST /auth/refresh`, `GET /auth/me` (login and register limited to 10 per 60s)

**Catalog:** `GET /products`, `/products/suggest`, `/products/slug/:slug`, `/products/:id`; `POST /products`, `PATCH`, `DELETE` (seller/admin); `GET /categories`, `/categories/slug/:slug`, `/categories/:id`; categories `POST`, `PATCH`, `DELETE` (admin)

**Commerce:** `GET /orders`, `/orders/:id`, `DELETE /orders/:id`, `PATCH /orders/items/:id/fulfillment` (seller), `PATCH /orders/:id/status` (admin); `GET /cart`, `POST /cart/items`, `PATCH` and `DELETE /cart/items/:id`, `DELETE /cart`, `POST /cart/merge`; `POST /checkout/coupon/validate`, `POST /checkout/order`

**Seller:** `POST /seller-profile/apply`, `GET` and `PATCH /seller-profile/me`, `GET /seller-profile/can-sell`, `/products`, `/earnings`, `/slug/:slug`; admin: `GET /seller-profile`, `PATCH /seller-profile/:id/review`

**Users (admin):** `GET /users`, `/users/:id`; `PATCH /users/:id/role`, `/ban`, `/unban`; self: `GET` and `PATCH /users/me`

**Wishlist:** `GET /wishlist`, `POST` and `DELETE /wishlist/items/:productId`, `GET /wishlist/check/:productId`

**Uploads:** `POST /upload/product`, `/logo`, `/review`, `/avatar` and matching `DELETE .../:filename`

**Reviews:** `GET /reviews/product/:productId`, `POST /reviews`, `POST /reviews/:id/reply`, `PATCH /reviews/:id/hide`, `POST /reviews/:id/helpful`, `DELETE /reviews/:id`

**Refunds:** `POST /refunds`, `GET /refunds` (admin), `PATCH /refunds/:id` (admin)

**Notifications:** `GET /notifications`, `/unread-count`, `PATCH /:id/read`, `PATCH /read-all`

**Reports (admin):** `GET /reports?dateFrom=&dateTo=`

**AI assistant:** `POST /assistant/chat` (optional auth, 20 per hour, 500 chars max)

</details>

## 🔒 Security

- JWT access (15m) and refresh (7d) in httpOnly cookies, rotation, reuse detection revokes the token family
- Account lockout after repeated failed logins
- Rate limits on auth, checkout, coupons and assistant, applied globally through Nest DI
- Role guards on every buyer, seller and admin route; cross-user access returns 404
- DTO validation, unknown fields and oversized payloads rejected
- Uploads: MIME + magic-byte check, 5 MB cap, random filenames
- bcrypt (12 rounds), helmet, CORS allowlist, secure cookies in production

## 💳 Payments

| Method | Status |
|---|---|
| Cash on Delivery | Always on |
| Demo card | Test provider (4242 succeeds, 4000 declines) |
| PayHere sandbox | Pluggable stub |
| Stripe | Stub, off by default (not available for Sri Lankan accounts) |

## 🖼 Image storage

`STORAGE_PROVIDER=local` writes to `uploads/products/` (dev). `cloudinary` is for hosts with an ephemeral disk. Both go through the same validation in `UploadService`. Seed product images are served from `web/public/images`.

## ☁️ Deployment

Web on **Vercel** (root `web`), API + PostgreSQL on a hosted provider, images on **Cloudinary**. Full copy-paste steps, variable table, smoke-test checklist and troubleshooting are in [`docs/DEPLOY.md`](docs/DEPLOY.md).

Order: database → API → web → set `CORS_ORIGIN` to the Vercel URL → redeploy API.

## 🗺 Roadmap

- [ ] Resend email integration (console stub today)
- [ ] PayHere and Stripe live gateways
- [ ] `/stores/[slug]` public store page
- [ ] Lighthouse: Performance ≥ 90, Accessibility ≥ 95 on the production build

## 👤 Author

**Mohammed Abrar (JAz)** · Computer Engineering student, Sri Lanka · open to full-stack roles

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](YOUR_LINKEDIN)
[![GitHub](https://img.shields.io/badge/GitHub-111?style=for-the-badge&logo=github&logoColor=white)](https://github.com/the-abrar)
[![Instagram](https://img.shields.io/badge/Instagram-E4405F?style=for-the-badge&logo=instagram&logoColor=white)](YOUR_INSTAGRAM)

MIT License · see `LICENSE`

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:2F6BFF,50:0B3D91,100:050816&height=120&section=footer" width="100%" alt="" />
