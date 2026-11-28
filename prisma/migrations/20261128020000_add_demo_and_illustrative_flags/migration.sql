-- Safe additive migration: distinguish demo catalog cars and illustrative images.
-- Non-destructive: existing rows default to FALSE; no data is modified or dropped.
ALTER TABLE "cars"
  ADD COLUMN IF NOT EXISTS "is_demo" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS "cars_is_demo_idx"
  ON "cars"("is_demo");

ALTER TABLE "car_images"
  ADD COLUMN IF NOT EXISTS "is_illustrative" BOOLEAN NOT NULL DEFAULT false;
