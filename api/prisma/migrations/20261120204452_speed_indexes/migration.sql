-- speed_indexes
-- Additive indexes only. Never reset or drop existing objects.

CREATE INDEX IF NOT EXISTS "Product_categoryId_isActive_idx" ON "Product"("categoryId", "isActive");
CREATE INDEX IF NOT EXISTS "Product_isActive_createdAt_idx" ON "Product"("isActive", "createdAt");
CREATE INDEX IF NOT EXISTS "Product_sellerId_isActive_idx" ON "Product"("sellerId", "isActive");
