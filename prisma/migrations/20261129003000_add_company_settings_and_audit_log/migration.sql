-- CreateTable: company_settings
CREATE TABLE IF NOT EXISTS "company_settings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "brand_name_en" TEXT NOT NULL,
    "brand_name_ar" TEXT NOT NULL,
    "legal_name" TEXT,
    "ssm_number" TEXT,
    "short_description_en" TEXT,
    "short_description_ar" TEXT,
    "whatsapp_number" TEXT,
    "workshop_whatsapp_number" TEXT,
    "phone_number" TEXT,
    "email" TEXT,
    "dpo_email" TEXT,
    "address_en" TEXT,
    "address_ar" TEXT,
    "city" TEXT,
    "state" TEXT,
    "country" TEXT,
    "google_maps_url" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "business_hours_en" TEXT,
    "business_hours_ar" TEXT,
    "facebook_url" TEXT,
    "instagram_url" TEXT,
    "twitter_url" TEXT,
    "tiktok_url" TEXT,
    "youtube_url" TEXT,
    "logo_url" TEXT,
    "logo_dark_url" TEXT,
    "favicon_url" TEXT,
    "policy_version" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" TEXT,

    CONSTRAINT "company_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable: company_settings_audit_logs
CREATE TABLE IF NOT EXISTS "company_settings_audit_logs" (
    "id" TEXT NOT NULL,
    "settings_id" TEXT NOT NULL DEFAULT 'default',
    "changed_by" TEXT NOT NULL,
    "field" TEXT NOT NULL,
    "old_value" TEXT,
    "new_value" TEXT,
    "is_legal_change" BOOLEAN NOT NULL DEFAULT false,
    "policy_version_after" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "company_settings_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "company_settings_audit_logs_created_at_idx" ON "company_settings_audit_logs"("created_at" DESC);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "company_settings_audit_logs_settings_id_created_at_idx" ON "company_settings_audit_logs"("settings_id", "created_at");
