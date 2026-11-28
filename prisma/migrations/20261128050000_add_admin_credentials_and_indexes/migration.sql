-- CreateTable: admin_credentials
CREATE TABLE IF NOT EXISTS "admin_credentials" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "password_changed_at" TIMESTAMP(3),
    "failed_attempts" INTEGER NOT NULL DEFAULT 0,
    "locked_until" TIMESTAMP(3),
    "session_version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admin_credentials_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "admin_credentials_username_key" ON "admin_credentials"("username");

-- Performance Indexes for public & admin queries
CREATE INDEX IF NOT EXISTS "categories_nameEn_idx" ON "categories"("nameEn");
CREATE INDEX IF NOT EXISTS "categories_createdAt_idx" ON "categories"("createdAt");

CREATE INDEX IF NOT EXISTS "cars_createdAt_idx" ON "cars"("createdAt");
CREATE INDEX IF NOT EXISTS "cars_isFeatured_isAvailable_createdAt_idx" ON "cars"("isFeatured", "isAvailable", "createdAt");
CREATE INDEX IF NOT EXISTS "cars_categoryId_isAvailable_createdAt_idx" ON "cars"("categoryId", "isAvailable", "createdAt");

CREATE INDEX IF NOT EXISTS "customers_createdAt_idx" ON "customers"("createdAt");

CREATE INDEX IF NOT EXISTS "bookings_carId_status_pickupDate_returnDate_idx" ON "bookings"("carId", "status", "pickupDate", "returnDate");
