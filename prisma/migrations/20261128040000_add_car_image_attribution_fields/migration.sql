-- Safe additive migration: add licensed photo provenance & attribution fields
-- (wikimedia / pexels / unsplash / pixabay / own, author, source_url, attribution_required).
-- Non-destructive: existing rows default safely with zero data loss.

DO $$
BEGIN
  CREATE TYPE "CarImageSource" AS ENUM (
    'OWN',
    'WIKIMEDIA',
    'PEXELS',
    'UNSPLASH',
    'PIXABAY',
    'LICENSED',
    'AI_GENERATED'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TYPE "CarImageSource" ADD VALUE IF NOT EXISTS 'WIKIMEDIA';
ALTER TYPE "CarImageSource" ADD VALUE IF NOT EXISTS 'PEXELS';
ALTER TYPE "CarImageSource" ADD VALUE IF NOT EXISTS 'UNSPLASH';
ALTER TYPE "CarImageSource" ADD VALUE IF NOT EXISTS 'PIXABAY';

ALTER TABLE "car_images"
  ADD COLUMN IF NOT EXISTS "source" "CarImageSource" NOT NULL DEFAULT 'OWN',
  ADD COLUMN IF NOT EXISTS "author" TEXT,
  ADD COLUMN IF NOT EXISTS "license" TEXT,
  ADD COLUMN IF NOT EXISTS "source_url" TEXT,
  ADD COLUMN IF NOT EXISTS "attribution_required" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "blur_data_url" TEXT;
