# Deployment

## Order of operations (important)

1. **Database first** — provision PostgreSQL (Railway plugin or Render DB).
2. **API second** — deploy the API service, run `migrate:deploy` and `seed:demo` once with `ALLOW_DEMO_SEED=true`, then remove `ALLOW_DEMO_SEED`.
3. **Web third** — deploy the Next.js app to Vercel with `API_URL` pointing at the API.
4. **CORS last** — set `CORS_ORIGINS` on the API to the Vercel URL and redeploy the API so the refresh-token cookie flows through the proxy.

---

## Cloudinary account (image storage)

Set `STORAGE_PROVIDER=cloudinary` on the API service so uploads go to Cloudinary instead of ephemeral disk.

1. Create a Cloudinary account at cloudinary.com.
2. From the Cloudinary dashboard, copy:
   - Cloud Name → `CLOUDINARY_CLOUD_NAME`
   - API Key → `CLOUDINARY_API_KEY`
   - API Secret → `CLOUDINARY_API_SECRET`
3. Set these three variables on the API service (never commit them).
4. Set `STORAGE_PROVIDER=cloudinary` on the API service.

---

## Railway (API + PostgreSQL)

1. Create a new Railway project.
2. Add a PostgreSQL plugin/service; Railway provisions `DATABASE_URL`.
3. Add the API service from this GitHub repo.
4. Root directory for the API service: `api` (or repo root if using the api Dockerfile).
5. Build command: `pnpm install --frozen-lockfile && pnpm --filter api build`
6. Start command: `pnpm --filter api start:prod` (runs `prisma migrate deploy && node dist/main.js`)
7. Healthcheck path: `/health`

### Railway API environment variables

| Variable                 | Where the value comes from                                                  |
| ------------------------ | --------------------------------------------------------------------------- |
| `NODE_ENV`               | `production`                                                                |
| `PORT`                   | `4000` (Railway injects `$PORT`; default 4000)                              |
| `HOST`                   | `0.0.0.0`                                                                   |
| `DATABASE_URL`           | From the Railway PostgreSQL plugin; append `?schema=public`                 |
| `API_URL`                | Your Railway API public URL, e.g. `https://<service>.up.railway.app`        |
| `WEB_URL`                | Your Vercel web URL, e.g. `https://jaz-store.vercel.app`                    |
| `CORS_ORIGINS`           | Your Vercel URL, e.g. `https://jaz-store.vercel.app` (set after web deploy) |
| `JWT_ACCESS_SECRET`      | Random string, ≥32 characters (generate per deploy)                         |
| `JWT_REFRESH_SECRET`     | Random string, ≥32 characters (generate per deploy)                         |
| `JWT_ACCESS_EXPIRES_IN`  | `15m`                                                                       |
| `JWT_REFRESH_EXPIRES_IN` | `7d`                                                                        |
| `BCRYPT_SALT_ROUNDS`     | `12`                                                                        |
| `COOKIE_SAME_SITE`       | `lax` (works via same-origin /backend proxy)                                |
| `COOKIE_SECURE`          | `true` (HTTPS in production)                                                |
| `COOKIE_DOMAIN`          | empty                                                                       |
| `STORAGE_PROVIDER`       | `cloudinary`                                                                |
| `CLOUDINARY_CLOUD_NAME`  | From your Cloudinary dashboard                                              |
| `CLOUDINARY_API_KEY`     | From your Cloudinary dashboard (secret)                                     |
| `CLOUDINARY_API_SECRET`  | From your Cloudinary dashboard (secret)                                     |
| `ALLOW_DEMO_SEED`        | Set to `true` once for the first deploy to seed demo accounts, then remove  |

### Railway seed (run once)

After the first API deploy, run `pnpm --filter api exec tsx scripts/seed-demo.ts` with `ALLOW_DEMO_SEED=true` set. This is idempotent (skip-if-exists). Remove `ALLOW_DEMO_SEED` after seeding.

---

## Vercel (web)

1. Import the repo on Vercel.
2. Root Directory: `web`.
3. Framework preset: Next.js (detected automatically).
4. Build command: `pnpm install --frozen-lockfile && pnpm run build`
5. Output Directory: `.next`

### Vercel web environment variables

| Variable               | Where the value comes from                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------------ |
| `NEXT_PUBLIC_API_MODE` | `proxy` (sends HttpOnly refresh cookie as same-origin via /backend)                                          |
| `NEXT_PUBLIC_API_URL`  | `http://localhost:4000` (only used in local dev; unused in production when proxy mode is on)                 |
| `NEXT_PUBLIC_APP_URL`  | Your Vercel URL, e.g. `https://jaz-store.vercel.app`                                                         |
| `NEXT_PUBLIC_SITE_ENV` | `production` for live; `staging` for preview/staging (enables robots noindex)                                |
| `API_URL`              | Your Railway API URL, e.g. `https://<service>.up.railway.app` (server-side, used by next.config.ts rewrites) |

---

## CORS and cookies for production

- `CORS_ORIGINS` on the API must be exactly the Vercel origin (no trailing slash), comma-separated if multiple.
- After deploying web to Vercel, set `CORS_ORIGINS` on the API to the Vercel URL and redeploy the API.
- Cookies: `secure=true` in production; `sameSite=lax` works because the web calls the API through the same-origin `/backend` proxy.
- Refresh token is HttpOnly; access token is returned in the JSON body and stored in `localStorage` by the client.

---

## Post-deploy smoke test checklist

- [ ] `GET https://<api>/health` returns 200 `{"status":"ok"}`
- [ ] `POST https://<api>/auth/login` with buyer1 sets `refresh_token` cookie (HttpOnly, SameSite=Lax, Path=/)
- [ ] `GET https://<api>/auth/me` with the access token returns the buyer user
- [ ] Web home page loads and product list renders (SSR)
- [ ] Add to cart → checkout → COD order creates and redirects to /orders
- [ ] Admin login → `/admin` loads; seller approval page lists seller3 as pending
- [ ] Image upload (seller) returns a URL; with Cloudinary the URL is on cloudinary.com

---

## Troubleshooting

| Problem                   | Likely cause                                                                                 | Fix                                                                                      |
| ------------------------- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| CORS error                | `CORS_ORIGINS` doesn't include the Vercel origin                                             | Set `CORS_ORIGINS=https://jaz-store.vercel.app` on the API and redeploy                  |
| Cookie not set            | `NEXT_PUBLIC_API_MODE` not set to `proxy`, or calling API directly instead of via `/backend` | Set `NEXT_PUBLIC_API_MODE=proxy` on Vercel; ensure the browser calls `/backend/auth/...` |
| Migration failed          | `DATABASE_URL` wrong or migrations not applied                                               | Run `pnpm --filter api exec prisma migrate deploy` on the API service                    |
| 502                       | API service not healthy or start command wrong                                               | Check Railway deploy logs; start command must be `pnpm --filter api start:prod`          |
| Images not showing        | `STORAGE_PROVIDER` not set or Cloudinary vars missing                                        | Set `STORAGE_PROVIDER=cloudinary` + `CLOUDINARY_*` on the API                            |
| Free tier sleeping        | Railway/Render free instances spin down after inactivity                                     | First request after sleep takes 30–60 s; expected, not a bug                             |
| Stack trace in production | `NODE_ENV` not set to `production`                                                           | Set `NODE_ENV=production` on the API                                                     |

---

## Environment variable summary (no values)

### Railway — API service

- `NODE_ENV`, `PORT`, `HOST`, `DATABASE_URL`, `API_URL`, `WEB_URL`, `CORS_ORIGINS`
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN`
- `BCRYPT_SALT_ROUNDS`
- `COOKIE_SAME_SITE`, `COOKIE_SECURE`, `COOKIE_DOMAIN`
- `STORAGE_PROVIDER`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `ALLOW_DEMO_SEED` (set to `true` once for initial seed, then remove)

### Vercel — web project

- `NEXT_PUBLIC_API_MODE`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SITE_ENV`
- `API_URL`
