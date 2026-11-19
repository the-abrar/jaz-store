# Deployment

## Web — Vercel

1. Import the `web` folder as the project root directory (Root Directory: `web`).
2. Framework preset: Next.js (detected automatically).
3. Build command: `pnpm build` (or `next build`); Output: `.next` (standalone).
4. Add environment variables in Vercel project settings:
   - `NEXT_PUBLIC_API_URL` = `https://<api>.up.railway.app` (or your Render API URL)
   - `NEXT_PUBLIC_APP_URL` = `https://jaz-store.vercel.app`
5. Deploy. Vercel runs `next build` on every push to the default branch.

## API + PostgreSQL — Railway (or Render)

### Railway

1. Add a PostgreSQL database service; note the `DATABASE_URL` it provisions.
2. Add the API service from this repo (root directory `api`, or the repo root with the api Dockerfile).
3. Set environment variables on the API service (see table below).
4. Set the start command: `node dist/main` (after `nest build`) — or use the Dockerfile `CMD`.
5. On release, run `npx prisma migrate deploy` so migrations apply additively (never reset/drop).
6. Seed demo data once: `npx tsx prisma/seed.ts` (idempotent — safe to repeat). Run it manually after the first deploy; do not hook it into every release.

### Render

1. Create a PostgreSQL database and a Web Service from the repo.
2. Build command: `pnpm install && pnpm --filter api prisma generate && pnpm --filter api build`
3. Start command: `pnpm --filter api start` (or `node dist/main`)
4. Set env vars below; add `DATABASE_URL` from the Render DB.
5. In Render, use a Release Command for `npx prisma migrate deploy`, then seed once manually.

### Environment variables (production)

| Variable               | Value                          | Notes                               |
| ---------------------- | ------------------------------ | ----------------------------------- |
| NODE_ENV               | production                     |                                     |
| PORT                   | 4000                           |                                     |
| HOST                   | 0.0.0.0                        |                                     |
| DATABASE_URL           | from Railway/Render Postgres   | append `?schema=public`             |
| JWT_ACCESS_SECRET      | random, ≥32 chars              | generate per deploy                 |
| JWT_REFRESH_SECRET     | random, ≥32 chars              | generate per deploy                 |
| JWT_ACCESS_EXPIRES_IN  | 15m                            |                                     |
| JWT_REFRESH_EXPIRES_IN | 7d                             |                                     |
| BCRYPT_SALT_ROUNDS     | 12                             |                                     |
| CORS_ORIGIN            | `https://jaz-store.vercel.app` | must match web origin exactly       |
| WEB_URL                | `https://jaz-store.vercel.app` |                                     |
| API_URL                | `https://<api>.up.railway.app` |                                     |
| COOKIE_SAME_SITE       | none                           | required for cross-site cookies     |
| COOKIE_SECURE          | true                           | HTTPS only                          |
| COOKIE_DOMAIN          |                                | empty                               |
| STORAGE_PROVIDER       | cloudinary                     | disk is ephemeral on Railway/Render |
| CLOUDINARY_CLOUD_NAME  | your cloud name                |                                     |
| CLOUDINARY_API_KEY     | your key                       | secret                              |
| CLOUDINARY_API_SECRET  | your secret                    | secret                              |

## CORS and cookies for production

- `CORS_ORIGIN` must be exactly the Vercel origin (no trailing slash).
- Cookies: `secure=true`, `sameSite=none` so the browser sends them cross-site to the API.
- Refresh token is HttpOnly; access token is HttpOnly; both rotated on refresh with reuse detection.

## Cloudinary setup

Set `STORAGE_PROVIDER=cloudinary` plus `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` on the API service. Uploads (products, reviews, logos, avatars) then go to Cloudinary instead of ephemeral disk.

## Post-deploy smoke test checklist

- [ ] `GET https://<api>/products` returns 200
- [ ] `POST https://<api>/auth/login` with buyer1 sets cookies and returns 200
- [ ] `GET https://<api>/auth/me` returns the buyer user
- [ ] Web home page loads and product list renders
- [ ] Add to cart → checkout → COD order creates and redirects to /orders
- [ ] Admin login → `/admin` loads; seller approval page lists seller3 as pending
- [ ] Image upload (seller) returns a URL; with Cloudinary the URL is on cloudinary.com

## Note: free tiers sleep

Railway/Render free (or trial) instances spin down after inactivity; the first request after sleep can take 30–60 s. This is expected, not a bug. Vercel hobby functions also cold-start.
