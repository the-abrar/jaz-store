-- Phase 4: Dashboards migration
-- Creates SellerProfile, Refund, AuditLog tables
-- Adds fulfillmentStatus and trackingNumber to OrderItem

-- SellerProfile table
CREATE TABLE "SellerProfile" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL UNIQUE,
  "storeName" TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  "logoUrl" TEXT,
  phone TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING',
  "rejectionReason" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT "SellerProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"(id) ON DELETE CASCADE
);

-- Refund table
CREATE TABLE "Refund" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "orderId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  amount NUMERIC(12, 2) NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'REQUESTED',
  "handledById" UUID,
  "handledAt" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT "Refund_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"(id) ON DELETE CASCADE,
  CONSTRAINT "Refund_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"(id) ON DELETE CASCADE,
  CONSTRAINT "Refund_handledById_fkey" FOREIGN KEY ("handledById") REFERENCES "User"(id)
);

-- AuditLog table
CREATE TABLE "AuditLog" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "actorId" UUID,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  "entityId" TEXT NOT NULL,
  metadata JSONB,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"(id)
);

-- OrderItem: add fulfillmentStatus and trackingNumber
ALTER TABLE "OrderItem" ADD COLUMN "fulfillmentStatus" TEXT NOT NULL DEFAULT 'PENDING';
ALTER TABLE "OrderItem" ADD COLUMN "trackingNumber" TEXT;

-- Indexes
CREATE INDEX "SellerProfile_slug_idx" ON "SellerProfile"(slug);
CREATE INDEX "SellerProfile_status_idx" ON "SellerProfile"(status);
CREATE INDEX "SellerProfile_userId_idx" ON "SellerProfile"("userId");
CREATE INDEX "Refund_orderId_idx" ON "Refund"("orderId");
CREATE INDEX "Refund_userId_idx" ON "Refund"("userId");
CREATE INDEX "Refund_status_idx" ON "Refund"(status);
CREATE INDEX "AuditLog_actorId_idx" ON "AuditLog"("actorId");
CREATE INDEX "AuditLog_entity_idx" ON "AuditLog"(entity);
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");
