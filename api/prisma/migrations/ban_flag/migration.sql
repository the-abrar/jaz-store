-- Ban flag: mark users as banned so they cannot log in, refresh, or use
-- existing access tokens. Unbanning clears the flag.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "banned" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "bannedAt" TIMESTAMP(3);
