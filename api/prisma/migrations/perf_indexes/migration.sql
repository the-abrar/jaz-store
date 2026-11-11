-- Performance indexes
-- Adds missing Order.createdAt index used by order listing (orderBy createdAt desc)
-- and seller earnings date-range filters.

CREATE INDEX IF NOT EXISTS "Order_createdAt_idx" ON "Order"("createdAt");
