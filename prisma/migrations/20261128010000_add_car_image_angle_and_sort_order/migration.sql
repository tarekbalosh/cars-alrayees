-- Safe additive migration: enforce per-car image angle, ordering, and uniqueness without dropping any data.
DO $$
BEGIN
  CREATE TYPE "CarImageAngle" AS ENUM ('FRONT', 'SIDE', 'REAR', 'INTERIOR', 'DETAIL');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "car_images"
  ADD COLUMN IF NOT EXISTS "angle" "CarImageAngle" NOT NULL DEFAULT 'FRONT',
  ADD COLUMN IF NOT EXISTS "sort_order" INTEGER NOT NULL DEFAULT 0;

-- Preserve existing ordering from orderIndex into sort_order (keep orderIndex column intact; zero data dropped).
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'car_images' AND column_name = 'orderIndex'
  ) THEN
    UPDATE "car_images"
    SET "sort_order" = "orderIndex"
    WHERE "sort_order" = 0 AND "orderIndex" <> 0;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "car_images_carId_sort_order_idx"
  ON "car_images"("carId", "sort_order");

CREATE UNIQUE INDEX IF NOT EXISTS "car_images_carId_url_key"
  ON "car_images"("carId", "url");
