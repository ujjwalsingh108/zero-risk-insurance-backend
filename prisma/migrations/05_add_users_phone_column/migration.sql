-- Add missing users.phone column required by current Prisma schema
ALTER TABLE "users"
ADD COLUMN "phone" TEXT;

-- Keep schema parity with Prisma model constraints/indexes
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");
CREATE INDEX "users_phone_idx" ON "users"("phone");
