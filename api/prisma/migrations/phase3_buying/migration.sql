-- Phase 3: Buying flow migration
-- Adds OrderStatusHistory, Wishlist, WishlistItem tables
-- Extends CartItem with variant selection
-- Extends OrderItem with variant snapshot
-- Changes Order currency default to LKR

-- CartItem: add variant columns
ALTER TABLE "CartItem" ADD COLUMN "variantId" UUID;
ALTER TABLE "CartItem" ADD COLUMN "variantName" TEXT;
ALTER TABLE "CartItem" ADD COLUMN "variantValue" TEXT;

-- Drop old unique constraint and add new one with variantId
ALTER TABLE "CartItem" DROP CONSTRAINT IF EXISTS "CartItem_cartId_productId_key";
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_cartId_productId_variantId_key" UNIQUE ("cartId", "productId", "variantId");

-- OrderItem: add variant snapshot columns
ALTER TABLE "OrderItem" ADD COLUMN "variantName" TEXT;
ALTER TABLE "OrderItem" ADD COLUMN "variantValue" TEXT;

-- Order: change currency default to LKR
ALTER TABLE "Order" ALTER COLUMN "currency" SET DEFAULT 'LKR';

-- OrderStatusHistory table
CREATE TABLE "OrderStatusHistory" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "orderId" UUID NOT NULL,
  status TEXT NOT NULL,
  note TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT "OrderStatusHistory_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"(id) ON DELETE CASCADE
);

-- Wishlist table
CREATE TABLE "Wishlist" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL UNIQUE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT "Wishlist_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"(id) ON DELETE CASCADE
);

-- WishlistItem table
CREATE TABLE "WishlistItem" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "wishlistId" UUID NOT NULL,
  "productId" UUID NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT "WishlistItem_wishlistId_fkey" FOREIGN KEY ("wishlistId") REFERENCES "Wishlist"(id) ON DELETE CASCADE,
  CONSTRAINT "WishlistItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"(id) ON DELETE CASCADE,
  CONSTRAINT "WishlistItem_wishlistId_productId_key" UNIQUE ("wishlistId", "productId")
);

-- Indexes
CREATE INDEX "OrderStatusHistory_orderId_idx" ON "OrderStatusHistory"("orderId");
CREATE INDEX "WishlistItem_wishlistId_idx" ON "WishlistItem"("wishlistId");
CREATE INDEX "WishlistItem_productId_idx" ON "WishlistItem"("productId");
