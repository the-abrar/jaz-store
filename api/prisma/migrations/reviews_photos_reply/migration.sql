-- Reviews: photos, seller reply, admin hide, helpful count, product rating aggregates
-- Add ReviewImage table
CREATE TABLE IF NOT EXISTS "ReviewImage" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "reviewId" UUID NOT NULL,
  url TEXT NOT NULL,
  alt TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT now(),
  CONSTRAINT "ReviewImage_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "Review"("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "ReviewImage_reviewId_idx" ON "ReviewImage"("reviewId");

-- Add new columns to Review (idempotent)
ALTER TABLE "Review" ADD COLUMN IF NOT EXISTS "isHidden" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Review" ADD COLUMN IF NOT EXISTS "sellerReply" TEXT;
ALTER TABLE "Review" ADD COLUMN IF NOT EXISTS "sellerRepliedAt" TIMESTAMP(3);
ALTER TABLE "Review" ADD COLUMN IF NOT EXISTS "helpfulCount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Review" ADD COLUMN IF NOT EXISTS "isApproved" BOOLEAN NOT NULL DEFAULT true;
CREATE INDEX IF NOT EXISTS "Review_isApproved_idx" ON "Review"("isApproved");

-- Add rating aggregate columns to Product
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "averageRating" DECIMAL(3,2);
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "reviewCount" INTEGER NOT NULL DEFAULT 0;
