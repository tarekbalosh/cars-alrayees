-- Safe additive migration: track image provenance (source), optional license note, and LQIP blur placeholder.
-- Non-destructive: existing rows default to 'OWN' with NULL license/blur_data_url; no data is modified or dropped.
DO $$
BEGIN
  CREATE TYPE "CarImageSource" AS ENUM ('OWN', 'LICENSED', 'AI_GENERATED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "car_images"
  ADD COLUMN IF NOT EXISTS "source" "CarImageSource" NOT NULL DEFAULT 'OWN',
  ADD COLUMN IF NOT EXISTS "license" TEXT,
  ADD COLUMN IF NOT EXISTS "blur_data_url" TEXT;
