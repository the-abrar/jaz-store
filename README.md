# JAz Store

Full-stack e-commerce platform — Phase 1 foundation.

## Stack

- **Web**: Next.js 15 (App Router), TypeScript, Tailwind CSS, Framer Motion, Lucide icons
- **API**: NestJS, REST, Prisma ORM, PostgreSQL, bcryptjs, JWT (access + refresh), class-validator, rate-limiter-flexible
- **Cache**: Redis (reserved for later phases)

## Repo layout

```
web/   # Next.js frontend (App Router)
api/   # NestJS backend + Prisma schema/migrations/seed
```

## Prerequisites

- Node.js >= 20
- pnpm >= 12
- PostgreSQL >= 15 (running locally)
- Redis (optional, later phases)

## Get started

```bash
# Install dependencies
pnpm install

# Configure environment
cp .env.example .env
cp api/.env.example api/.env
cp web/.env.example web/.env.local
# Edit api/.env with your PostgreSQL DATABASE_URL

# Generate Prisma client
pnpm db:generate

# Create and run migrations
pnpm db:migrate

# Seed the database (1 admin, 2 sellers, 10 categories, 40 products)
pnpm db:seed

# Run both apps in dev
pnpm dev
```

- API: http://localhost:4000
- Web: http://localhost:3000

## Seed accounts

| Role   | Email             | Password   |
| ------ | ----------------- | ---------- |
| ADMIN  | admin@jaz.store   | Admin123!  |
| SELLER | seller1@jaz.store | Seller123! |
| SELLER | seller2@jaz.store | Seller123! |

## Scripts

- `pnpm dev` — run web + API in dev
- `pnpm build` — build both apps
- `pnpm lint` — ESLint
- `pnpm format` — Prettier
- `pnpm db:generate` — generate Prisma client
- `pnpm db:migrate` — run Prisma migrations
- `pnpm db:seed` — seed database
- `pnpm db:studio` — open Prisma Studio

## Design tokens

| Token        | Value   |
| ------------ | ------- |
| Background   | #0A0E1A |
| Surface      | #121829 |
| Accent       | #2F6BFF |
| Accent hover | #6C9CFF |
| Text         | #FFFFFF |
| Muted        | #8A93A6 |
