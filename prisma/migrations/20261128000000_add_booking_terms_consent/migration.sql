-- Safe additive migration: record explicit customer legal policy consent on bookings.
-- Existing rows are preserved with NULL values; no data is modified or dropped.
ALTER TABLE "bookings"
  ADD COLUMN IF NOT EXISTS "terms_accepted_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "terms_version" TEXT;
