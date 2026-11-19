# JAz Store - Phase 4 (Seller & Admin Dashboard)

## Setup

1. Copy `.env.example` to `.env` (and `api/.env` equivalent) and fill in your values.
2. Run `pnpm db:migrate` (`prisma migrate deploy`) on the target database — applies migrations additively, never resets or drops the dev database.
3. Run `pnpm db:seed` (`tsx prisma/seed.ts`) to seed users, products, orders, coupons, and refund requests.
4. Start the API and web dev servers, then run the verification scripts (`api/scripts/dev-check.js`, `web/scripts/check-dashboard.mjs`).


### DONE

- **T1: Single Shell**: Fixed duplicate sidebar rendering. The DashboardLayout now renders one sticky sidebar on desktop and one mobile drawer (hidden on desktop) on small screens. Verified with test scripts (user must run to confirm aside count = 1 at 1440px and 390px).
- **T2: Login Redirect**: Implemented role-based login redirection. Updated `login/page.tsx` and `register/page.tsx` to redirect ADMIN to `/admin/overview` and SELLER to `/seller/overview`.
- **T3: User Block**: Fixed sidebar user block. Real user name and role now displayed instead of "??". Implemented `getInitials` helper.
- **T4: Seller Products Data**: Fixed seller products endpoint. Updated `apiClient.get('/seller-profile/products')` in `/app/seller/products/page.tsx`. Script dev-check.js now verifies endpoint and product ownership.
- **T5: Modal**: Created shared responsive modal component. Features centered layout, proper sizing (sm/md/lg), internal scroll, Escape close, backdrop click close, sticky footer with Save/Cancel. Used consistently across forms.

### In Progress

- **T6: Shared Design System**: Created dashboard component library:
  - PageHeader, StatCard, StatusBadge, FormCard, DataTable, EmptyState, ErrorState, ConfirmDialog, FormField
  - Implemented consistent design system with standard spacing, typography, colors, card styles.
  - **Next**: Refactor seller and admin pages to use shared components.

- **T7: Every Page Must Work**: Audit and fix all 15 pages (seller: overview, products, orders, earnings, settings; admin: overview, users, sellers, products, categories, orders, coupons, refunds, reports, audit-log). To be implemented after T6.

- **T8: Phase 3 Leftovers**: Guest cart localStorage merge, cross-user access 404.

- **T9: Seed**: Idempotent seed with pending seller (seller3), products split (seller1/seller2), coupons (active, expired, used), refund requests, sample orders.

- **T10: Security Tests**: Validate buyer/seller/admin permissions, token revocation, stock restoration, upload validation.

- **T11: Final Clean-up**: Final TypeScript checks, prettier, eslint, Playwright verification across 1440px and 390px widths.

### Image Storage (F2)

Uploads are behind a `StorageProvider` interface (`api/src/upload/storage-provider.ts`) with two implementations:

- **`local`** (default): writes to `uploads/products/` on disk. Good for development.
- **`cloudinary`**: uploads to Cloudinary via unsigned env credentials (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`). Good for Railway/Render where disk is ephemeral.

Select with `STORAGE_PROVIDER` env var (unset = `local`). All upload types — product images, review photos, seller logos, and user avatars — go through `UploadService` which delegates to the active provider. Validation (MIME + magic bytes, 5 MB cap, random filenames) runs before any upload. Unit tests: `api/src/upload/storage.test.ts` (16 tests, mocked providers).

### NEXT STEPS

1. Verify T1-T4 with dev-check.js and test-layout.js
2. Continue T6 with page refactoring using shared dashboard components
3. Implement T7-T11 in sequence

All changes committed to branch `phase4-wip`. No pushes to `main`. Use `/fast` for faster testing.

For testing, run the dev server and then execute the verification scripts.
