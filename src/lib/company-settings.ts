import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import type { CompanySettings, CompanySettingsAuditLog } from '@prisma/client';
import prisma from '@/infrastructure/database/prisma';
import { siteConfig } from '@/config/site';
import { isTodoValue, legalConfig, POLICY_VERSION } from '@/config/legal';
import {
  CACHE_TAGS,
  CACHE_TTL_SECONDS,
  invalidateCompanySettingsCache,
} from '@/lib/cache';
import {
  buildGoogleMapsHref,
  buildTelHref,
  bumpPolicyVersion,
  LEGAL_SENSITIVE_FIELDS,
  normalizePhoneToE164,
  TRACKED_COMPANY_FIELDS,
  validateCompanySettingsInput,
  type CompanySettingsData,
  type CompanySettingsFieldKey,
  type CompanySettingsInput,
  type CompanyValidationErrorCode,
} from '@/lib/company-settings-validation';
import { DEFAULT_CURRENCY, SITE_URL } from '@/lib/constants';

export const COMPANY_SETTINGS_ROW_ID = 'default';

export interface CompanySettingsAuditEntry {
  id: string;
  changedBy: string;
  field: string;
  oldValue: string | null;
  newValue: string | null;
  isLegalChange: boolean;
  policyVersionAfter: string | null;
  createdAt: string;
}

export interface CompanySettingsDbClient {
  companySettings: Pick<
    typeof prisma.companySettings,
    'findUnique' | 'upsert'
  >;
  companySettingsAuditLog: Pick<
    typeof prisma.companySettingsAuditLog,
    'createMany' | 'findMany'
  >;
  $transaction: <T>(
    fn: (tx: {
      companySettings: Pick<typeof prisma.companySettings, 'upsert'>;
      companySettingsAuditLog: Pick<
        typeof prisma.companySettingsAuditLog,
        'createMany'
      >;
    }) => Promise<T>
  ) => Promise<T>;
}

function cleanSeedLegalValue(val: string | undefined): string | null {
  const trimmed = val?.trim();
  if (!trimmed || isTodoValue(trimmed)) return null;
  return trimmed;
}

function cleanSeedSocialUrl(val: string | undefined): string | null {
  const trimmed = val?.trim();
  if (!trimmed || trimmed === '#' || !trimmed.startsWith('https://')) {
    return null;
  }
  return trimmed;
}

/**
 * Fallback/seed company settings copied strictly from the existing values in
 * `src/config/site.ts` and `src/config/legal.ts` (never fabricating missing fields).
 */
export function getFallbackCompanySettings(): CompanySettingsData {
  const rawWhatsapp = siteConfig.contact.whatsappNumber;
  const rawWorkshopWhatsapp = siteConfig.contact.workshopWhatsappNumber;
  const rawPhone =
    process.env.NEXT_PUBLIC_COMPANY_PHONE?.trim() || siteConfig.contact.phoneDisplay;
  const rawEmail =
    process.env.NEXT_PUBLIC_COMPANY_EMAIL?.trim() || siteConfig.contact.email;
  const rawDpo = process.env.NEXT_PUBLIC_DPO_EMAIL?.trim() || null;

  const legalAddressEn =
    cleanSeedLegalValue(process.env.NEXT_PUBLIC_COMPANY_ADDRESS_EN) ??
    cleanSeedLegalValue(siteConfig.contact.address.fullEn);
  const legalAddressAr =
    cleanSeedLegalValue(process.env.NEXT_PUBLIC_COMPANY_ADDRESS_AR) ??
    cleanSeedLegalValue(siteConfig.contact.address.fullAr);

  return {
    brandNameEn: siteConfig.brand.nameEn,
    brandNameAr: siteConfig.brand.nameAr,
    legalName:
      cleanSeedLegalValue(process.env.NEXT_PUBLIC_COMPANY_LEGAL_NAME) ??
      cleanSeedLegalValue(legalConfig.company.legalName),
    ssmNumber:
      cleanSeedLegalValue(process.env.NEXT_PUBLIC_COMPANY_SSM_NO) ??
      cleanSeedLegalValue(legalConfig.company.ssmNumber),
    shortDescriptionEn:
      'Al Rayees SDN BHD is your full-service automotive hub in Malaysia—offering reliable short-term and long-term car rental, corporate leasing, and certified repair & maintenance workshop services.',
    shortDescriptionAr:
      'Al Rayees SDN BHD هي مركزك المتكامل للسيارات في ماليزيا — نقدم تأجير السيارات قصير وطويل الأجل وتأجير الشركات، إلى جانب ورشة معتمدة للإصلاح والصيانة.',
    whatsappNumber: rawWhatsapp ? normalizePhoneToE164(rawWhatsapp, '+60') : null,
    workshopWhatsappNumber: rawWorkshopWhatsapp
      ? normalizePhoneToE164(rawWorkshopWhatsapp, '+60')
      : null,
    phoneNumber: rawPhone ? normalizePhoneToE164(rawPhone, '+60') : null,
    email: rawEmail || null,
    dpoEmail: rawDpo,
    addressEn: legalAddressEn,
    addressAr: legalAddressAr,
    city: 'Kuala Lumpur',
    state: 'Wilayah Persekutuan Kuala Lumpur',
    country: legalConfig.company.countryEn,
    googleMapsUrl: siteConfig.contact.googleMapsUrl,
    latitude: null,
    longitude: null,
    businessHoursEn: siteConfig.contact.businessHours.en.join('\n'),
    businessHoursAr: siteConfig.contact.businessHours.ar.join('\n'),
    facebookUrl: cleanSeedSocialUrl(siteConfig.social.facebook),
    instagramUrl: cleanSeedSocialUrl(siteConfig.social.instagram),
    twitterUrl: cleanSeedSocialUrl(siteConfig.social.twitter),
    tiktokUrl: null,
    youtubeUrl: null,
    logoUrl: siteConfig.brand.logo.navSrc,
    logoDarkUrl: siteConfig.brand.logo.onDarkSrc,
    faviconUrl: '/favicon.ico',
    policyVersion: POLICY_VERSION,
    updatedAt: null,
    updatedBy: null,
  };
}

const LEGACY_LOGO_URL_MAP: Record<string, string> = {
  '/images/brand/al-rayees-logo-nav.webp': '/images/brand/al-rayees-sdn-logo-nav.webp',
  '/images/brand/al-rayees-logo.webp': '/images/brand/al-rayees-sdn-logo.webp',
  '/images/brand/al-rayees-logo-on-dark.webp': '/images/brand/al-rayees-sdn-logo-on-dark.webp',
  '/images/brand/al-rayees-mark.webp': '/images/brand/al-rayees-sdn-mark.webp',
};

function upgradeLegacyLogoPath(val: string | null | undefined): string | null {
  if (!val) return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  return LEGACY_LOGO_URL_MAP[trimmed] ?? trimmed;
}

function upgradeLegacyPhone(val: string | null | undefined): string | null {
  if (!val) return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  if (trimmed === '+601169397149' || trimmed === '601169397149') {
    return '+601168206810';
  }
  return trimmed;
}

function upgradeLegacyBrandName(val: string): string {
  const trimmed = val.trim();
  if (
    trimmed === 'Al Rayees Autocare' ||
    trimmed === 'الريس أوتو كير' ||
    trimmed === 'AL RAYEES SDN. BHD.' ||
    trimmed === 'AL RAYEES SDN BHD'
  ) {
    return siteConfig.brand.nameEn;
  }
  return val;
}

function upgradeLegacyLegalName(val: string | null | undefined): string | null {
  if (!val) return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  if (
    trimmed === 'AL RAYEES SDN. BHD.' ||
    trimmed === 'AL RAYEES SDN BHD' ||
    trimmed === 'Al Rayees Sdn. Bhd.'
  ) {
    return legalConfig.company.legalName;
  }
  return trimmed;
}

function upgradeLegacyShortDescription(val: string | null | undefined): string | null {
  if (!val) return null;
  return val
    .replace(/AL RAYEES SDN\. BHD\./g, siteConfig.brand.nameEn)
    .replace(/Al Rayees Autocare/g, siteConfig.brand.nameEn)
    .replace(/الريس أوتو كير/g, siteConfig.brand.nameAr);
}

function upgradeLegacyEmail(val: string | null | undefined): string | null {
  if (!val) return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (
    lower === 'info@alrayeesmotors.com' ||
    lower === 'info@alrayeesautocare.com'
  ) {
    return siteConfig.contact.email;
  }
  return trimmed;
}

const LEGACY_ADDRESSES = new Set([
  '123 Business Avenue, KLCC, 50450 Kuala Lumpur, Malaysia',
  '123 شارع الأعمال، KLCC، 50450 كوالالمبور، ماليزيا',
  '373, Jalan Ampang, Batu 4, 50450 Kuala Lumpur, Malaysia',
  '373، جالان أمبانغ، باتو 4، 50450 كوالالمبور، ماليزيا',
  '373, Jln Ampang, Desa Pahlawan, 55000 Kuala Lumpur, Wilayah Persekutuan Kuala Lumpur',
]);

const LEGACY_GOOGLE_MAPS_URLS = new Set([
  'https://www.google.com/maps/search/?api=1&query=373+Jalan+Ampang+Batu+4+50450+Kuala+Lumpur+Malaysia',
  'https://www.google.com/maps/search/?api=1&query=373%2C+Jln+Ampang%2C+Desa+Pahlawan%2C+55000+Kuala+Lumpur%2C+Wilayah+Persekutuan+Kuala+Lumpur',
]);

function upgradeLegacyAddress(
  val: string | null | undefined,
  locale: 'en' | 'ar'
): string | null {
  if (!val) return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  if (LEGACY_ADDRESSES.has(trimmed)) {
    return locale === 'ar'
      ? siteConfig.contact.address.fullAr
      : siteConfig.contact.address.fullEn;
  }
  return trimmed;
}

function upgradeLegacyGoogleMapsUrl(
  val: string | null | undefined,
  resolvedAddressEn: string | null
): string | null {
  const trimmed = val?.trim() || '';
  if (!trimmed) {
    if (resolvedAddressEn === siteConfig.contact.address.fullEn) {
      return siteConfig.contact.googleMapsUrl;
    }
    return null;
  }
  if (LEGACY_GOOGLE_MAPS_URLS.has(trimmed)) {
    return siteConfig.contact.googleMapsUrl;
  }
  return trimmed;
}

function mapRowToSettings(row: CompanySettings): CompanySettingsData {
  const whatsappNumber = upgradeLegacyPhone(row.whatsappNumber);
  const phoneNumber = upgradeLegacyPhone(row.phoneNumber);
  const rawWorkshop = upgradeLegacyPhone(row.workshopWhatsappNumber);
  // Deduplicate separate workshop line when identical to main WhatsApp number
  const workshopWhatsappNumber =
    rawWorkshop && rawWorkshop === whatsappNumber ? null : rawWorkshop;
  const addressEn = upgradeLegacyAddress(row.addressEn, 'en');
  const addressAr = upgradeLegacyAddress(row.addressAr, 'ar');

  return {
    brandNameEn: upgradeLegacyBrandName(row.brandNameEn),
    brandNameAr: upgradeLegacyBrandName(row.brandNameAr),
    legalName: upgradeLegacyLegalName(row.legalName),
    ssmNumber: row.ssmNumber ?? null,
    shortDescriptionEn: upgradeLegacyShortDescription(row.shortDescriptionEn),
    shortDescriptionAr: upgradeLegacyShortDescription(row.shortDescriptionAr),
    whatsappNumber,
    workshopWhatsappNumber,
    phoneNumber,
    email: upgradeLegacyEmail(row.email),
    dpoEmail: upgradeLegacyEmail(row.dpoEmail),
    addressEn,
    addressAr,
    city: row.city ?? null,
    state: row.state ?? null,
    country: row.country ?? null,
    googleMapsUrl: upgradeLegacyGoogleMapsUrl(row.googleMapsUrl, addressEn),
    latitude: row.latitude ?? null,
    longitude: row.longitude ?? null,
    businessHoursEn: row.businessHoursEn ?? null,
    businessHoursAr: row.businessHoursAr ?? null,
    facebookUrl: row.facebookUrl ?? null,
    instagramUrl: row.instagramUrl ?? null,
    twitterUrl: row.twitterUrl ?? null,
    tiktokUrl: row.tiktokUrl ?? null,
    youtubeUrl: row.youtubeUrl ?? null,
    logoUrl: upgradeLegacyLogoPath(row.logoUrl),
    logoDarkUrl: upgradeLegacyLogoPath(row.logoDarkUrl),
    faviconUrl: row.faviconUrl ?? null,
    policyVersion: row.policyVersion?.trim() || POLICY_VERSION,
    updatedAt: row.updatedAt ? row.updatedAt.toISOString() : null,
    updatedBy: row.updatedBy ?? null,
  };
}

function mapAuditRow(row: CompanySettingsAuditLog): CompanySettingsAuditEntry {
  return {
    id: row.id,
    changedBy: row.changedBy,
    field: row.field,
    oldValue: row.oldValue ?? null,
    newValue: row.newValue ?? null,
    isLegalChange: row.isLegalChange,
    policyVersionAfter: row.policyVersionAfter ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

/**
 * Ensures the singleton `company_settings` row exists in the database.
 * On first run when empty, seeds from existing values in `site.ts`/`legal.ts`.
 * Falls back safely to static config if the database is unreachable.
 */
export async function queryCompanySettingsDirect(
  db: Pick<CompanySettingsDbClient, 'companySettings'> = prisma
): Promise<CompanySettingsData> {
  try {
    const existing = await db.companySettings.findUnique({
      where: { id: COMPANY_SETTINGS_ROW_ID },
    });

    if (existing) {
      // Auto-upgrade legacy untouched `system-seed` rows (e.g. old Al Rayees Motors / placeholder address)
      if (existing.updatedBy === 'system-seed') {
        const seed = getFallbackCompanySettings();
        const patch: Record<string, unknown> = {};

        if (
          existing.brandNameEn === 'Al Rayees Motors' ||
          existing.brandNameEn === 'Al Rayees Autocare' ||
          existing.brandNameEn === 'AL RAYEES SDN. BHD.'
        ) {
          patch.brandNameEn = seed.brandNameEn;
        }
        if (
          existing.brandNameAr === 'الريس موتورز' ||
          existing.brandNameAr === 'الريس أوتو كير' ||
          existing.brandNameAr === 'AL RAYEES SDN. BHD.'
        ) {
          patch.brandNameAr = seed.brandNameAr;
        }
        if (
          (!existing.legalName || existing.legalName === 'AL RAYEES SDN. BHD.') &&
          seed.legalName
        ) {
          patch.legalName = seed.legalName;
        }
        if (!existing.ssmNumber && seed.ssmNumber) {
          patch.ssmNumber = seed.ssmNumber;
        }
        if (existing.phoneNumber === '+601169397149' || !existing.phoneNumber) {
          patch.phoneNumber = seed.phoneNumber;
        }
        if (existing.whatsappNumber === '+601169397149' || !existing.whatsappNumber) {
          patch.whatsappNumber = seed.whatsappNumber;
        }
        if (existing.workshopWhatsappNumber === '+601168206810') {
          patch.workshopWhatsappNumber = null;
        }
        if (
          !existing.email ||
          existing.email === 'info@alrayeesmotors.com' ||
          existing.email === 'info@alrayeesautocare.com'
        ) {
          patch.email = seed.email;
        }
        if (!existing.addressEn || LEGACY_ADDRESSES.has(existing.addressEn.trim())) {
          patch.addressEn = seed.addressEn;
        }
        if (!existing.addressAr || LEGACY_ADDRESSES.has(existing.addressAr.trim())) {
          patch.addressAr = seed.addressAr;
        }
        if (!existing.state && seed.state) {
          patch.state = seed.state;
        }
        if (
          (!existing.googleMapsUrl ||
            LEGACY_GOOGLE_MAPS_URLS.has(existing.googleMapsUrl.trim())) &&
          seed.googleMapsUrl
        ) {
          patch.googleMapsUrl = seed.googleMapsUrl;
        }
        if (
          existing.shortDescriptionEn?.includes('Al Rayees Motors') ||
          existing.shortDescriptionEn?.includes('Al Rayees Autocare') ||
          existing.shortDescriptionEn?.includes('AL RAYEES SDN. BHD.')
        ) {
          patch.shortDescriptionEn = seed.shortDescriptionEn;
        }
        if (
          existing.shortDescriptionAr?.includes('الريس موتورز') ||
          existing.shortDescriptionAr?.includes('الريس أوتو كير') ||
          existing.shortDescriptionAr?.includes('AL RAYEES SDN. BHD.')
        ) {
          patch.shortDescriptionAr = seed.shortDescriptionAr;
        }

        if (existing.logoUrl && LEGACY_LOGO_URL_MAP[existing.logoUrl]) {
          patch.logoUrl = LEGACY_LOGO_URL_MAP[existing.logoUrl];
        }
        if (existing.logoDarkUrl && LEGACY_LOGO_URL_MAP[existing.logoDarkUrl]) {
          patch.logoDarkUrl = LEGACY_LOGO_URL_MAP[existing.logoDarkUrl];
        }
        if (existing.policyVersion !== POLICY_VERSION) {
          patch.policyVersion = POLICY_VERSION;
        }

        if (Object.keys(patch).length > 0) {
          patch.policyVersion = POLICY_VERSION;
          const refreshed = await db.companySettings.upsert({
            where: { id: COMPANY_SETTINGS_ROW_ID },
            update: patch,
            create: {
              id: COMPANY_SETTINGS_ROW_ID,
              brandNameEn: seed.brandNameEn,
              brandNameAr: seed.brandNameAr,
              legalName: seed.legalName,
              ssmNumber: seed.ssmNumber,
              shortDescriptionEn: seed.shortDescriptionEn,
              shortDescriptionAr: seed.shortDescriptionAr,
              whatsappNumber: seed.whatsappNumber,
              workshopWhatsappNumber: seed.workshopWhatsappNumber,
              phoneNumber: seed.phoneNumber,
              email: seed.email,
              dpoEmail: seed.dpoEmail,
              addressEn: seed.addressEn,
              addressAr: seed.addressAr,
              city: seed.city,
              state: seed.state,
              country: seed.country,
              googleMapsUrl: seed.googleMapsUrl,
              latitude: seed.latitude,
              longitude: seed.longitude,
              businessHoursEn: seed.businessHoursEn,
              businessHoursAr: seed.businessHoursAr,
              facebookUrl: seed.facebookUrl,
              instagramUrl: seed.instagramUrl,
              twitterUrl: seed.twitterUrl,
              tiktokUrl: seed.tiktokUrl,
              youtubeUrl: seed.youtubeUrl,
              logoUrl: seed.logoUrl,
              logoDarkUrl: seed.logoDarkUrl,
              faviconUrl: seed.faviconUrl,
              policyVersion: seed.policyVersion,
              updatedBy: 'system-seed',
            },
          });
          return mapRowToSettings(refreshed);
        }
      }

      return mapRowToSettings(existing);
    }

    const seed = getFallbackCompanySettings();
    const created = await db.companySettings.upsert({
      where: { id: COMPANY_SETTINGS_ROW_ID },
      update: {},
      create: {
        id: COMPANY_SETTINGS_ROW_ID,
        brandNameEn: seed.brandNameEn,
        brandNameAr: seed.brandNameAr,
        legalName: seed.legalName,
        ssmNumber: seed.ssmNumber,
        shortDescriptionEn: seed.shortDescriptionEn,
        shortDescriptionAr: seed.shortDescriptionAr,
        whatsappNumber: seed.whatsappNumber,
        workshopWhatsappNumber: seed.workshopWhatsappNumber,
        phoneNumber: seed.phoneNumber,
        email: seed.email,
        dpoEmail: seed.dpoEmail,
        addressEn: seed.addressEn,
        addressAr: seed.addressAr,
        city: seed.city,
        state: seed.state,
        country: seed.country,
        googleMapsUrl: seed.googleMapsUrl,
        latitude: seed.latitude,
        longitude: seed.longitude,
        businessHoursEn: seed.businessHoursEn,
        businessHoursAr: seed.businessHoursAr,
        facebookUrl: seed.facebookUrl,
        instagramUrl: seed.instagramUrl,
        twitterUrl: seed.twitterUrl,
        tiktokUrl: seed.tiktokUrl,
        youtubeUrl: seed.youtubeUrl,
        logoUrl: seed.logoUrl,
        logoDarkUrl: seed.logoDarkUrl,
        faviconUrl: seed.faviconUrl,
        policyVersion: seed.policyVersion,
        updatedBy: 'system-seed',
      },
    });

    return mapRowToSettings(created);
  } catch (error) {
    // Graceful fallback when DB is unreachable (e.g. build-time or transient outage)
    if (process.env.NODE_ENV !== 'test') {
      console.warn(
        '[company-settings] Falling back to static config:',
        error instanceof Error ? error.message : 'unknown error'
      );
    }
    return getFallbackCompanySettings();
  }
}

const getCachedCompanySettingsInternal = unstable_cache(
  async () => queryCompanySettingsDirect(prisma),
  ['public-company-settings-v9'],
  {
    tags: [CACHE_TAGS.companySettings],
    revalidate: CACHE_TTL_SECONDS.companySettings,
  }
);

/**
 * Single source of truth for all public pages, layouts, metadata, legal pages,
 * and JSON-LD. Deduplicated per request via `React.cache` and cached across
 * requests via `unstable_cache` (10 min TTL, tag: `company-settings`).
 */
export const getCompanySettings = cache(
  async (): Promise<CompanySettingsData> => {
    return getCachedCompanySettingsInternal();
  }
);

/**
 * Uncached live read strictly for the Admin Settings page & API routes.
 */
export async function getLiveCompanySettings(
  db: Pick<CompanySettingsDbClient, 'companySettings'> = prisma
): Promise<CompanySettingsData> {
  return queryCompanySettingsDirect(db);
}

/**
 * Fetches the most recent audit log entries (default: 20) for admin review.
 */
export async function getCompanySettingsAuditLogs(
  limit = 20,
  db: Pick<CompanySettingsDbClient, 'companySettingsAuditLog'> = prisma
): Promise<CompanySettingsAuditEntry[]> {
  try {
    const rows = await db.companySettingsAuditLog.findMany({
      where: { settingsId: COMPANY_SETTINGS_ROW_ID },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return rows.map(mapAuditRow);
  } catch {
    return [];
  }
}

function serializeAuditValue(val: string | number | null | undefined): string | null {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  return s.length > 0 ? s : null;
}

export type SaveCompanySettingsResult =
  | {
      ok: true;
      settings: CompanySettingsData;
      changedFields: CompanySettingsFieldKey[];
      legalChanged: boolean;
      policyVersion: string;
      auditLogs: CompanySettingsAuditEntry[];
    }
  | {
      ok: false;
      status: number;
      errorCode: 'VALIDATION_ERROR' | 'SAVE_FAILED';
      fieldErrors?: Partial<
        Record<CompanySettingsFieldKey, CompanyValidationErrorCode>
      >;
    };

/**
 * Validates, persists, logs field-level audit history, bumps `policyVersion`
 * when legal fields change, and invalidates public caches immediately.
 */
export async function saveCompanySettings(
  input: CompanySettingsInput,
  actor: string,
  options: {
    db?: CompanySettingsDbClient;
    invalidateCache?: () => void;
    now?: Date;
  } = {}
): Promise<SaveCompanySettingsResult> {
  const validation = validateCompanySettingsInput(input);
  if (!validation.valid || !validation.data) {
    return {
      ok: false,
      status: 400,
      errorCode: 'VALIDATION_ERROR',
      fieldErrors: validation.fieldErrors,
    };
  }

  const db = options.db ?? (prisma as unknown as CompanySettingsDbClient);
  const invalidate = options.invalidateCache ?? invalidateCompanySettingsCache;
  const now = options.now ?? new Date();
  const nextData = validation.data;
  const changedBy = actor.trim() || 'admin';

  try {
    const current = await queryCompanySettingsDirect(db);

    const changes: Array<{
      field: CompanySettingsFieldKey;
      oldValue: string | null;
      newValue: string | null;
      isLegalChange: boolean;
    }> = [];

    for (const field of TRACKED_COMPANY_FIELDS) {
      const prevVal = serializeAuditValue(current[field]);
      const nextVal = serializeAuditValue(nextData[field]);
      if (prevVal !== nextVal) {
        changes.push({
          field,
          oldValue: prevVal,
          newValue: nextVal,
          isLegalChange: (LEGAL_SENSITIVE_FIELDS as readonly string[]).includes(field),
        });
      }
    }

    const legalChanged = changes.some((c) => c.isLegalChange);
    const nextPolicyVersion = legalChanged
      ? bumpPolicyVersion(current.policyVersion || POLICY_VERSION, now)
      : current.policyVersion || POLICY_VERSION;

    const savedRow = await db.$transaction(async (tx) => {
      const upserted = await tx.companySettings.upsert({
        where: { id: COMPANY_SETTINGS_ROW_ID },
        update: {
          ...nextData,
          policyVersion: nextPolicyVersion,
          updatedBy: changedBy,
        },
        create: {
          id: COMPANY_SETTINGS_ROW_ID,
          ...nextData,
          policyVersion: nextPolicyVersion,
          updatedBy: changedBy,
        },
      });

      if (changes.length > 0) {
        await tx.companySettingsAuditLog.createMany({
          data: changes.map((c) => ({
            settingsId: COMPANY_SETTINGS_ROW_ID,
            changedBy,
            field: c.field,
            oldValue: c.oldValue,
            newValue: c.newValue,
            isLegalChange: c.isLegalChange,
            policyVersionAfter: c.isLegalChange ? nextPolicyVersion : null,
          })),
        });
      }

      return upserted;
    });

    invalidate();

    const auditLogs = await getCompanySettingsAuditLogs(20, db);

    return {
      ok: true,
      settings: mapRowToSettings(savedRow),
      changedFields: changes.map((c) => c.field),
      legalChanged,
      policyVersion: nextPolicyVersion,
      auditLogs,
    };
  } catch (error) {
    if (process.env.NODE_ENV !== 'test') {
      console.error(
        '[company-settings] Failed to save settings:',
        error instanceof Error ? error.message : 'unknown error'
      );
    }
    return {
      ok: false,
      status: 500,
      errorCode: 'SAVE_FAILED',
    };
  }
}

export interface ResolvedLegalCompany {
  brandNameEn: string;
  brandNameAr: string;
  legalName: string;
  ssmNumber: string;
  addressEn: string;
  addressAr: string;
  googleMapsHref: string | null;
  email: string | null;
  dpoEmail: string | null;
  phoneDisplay: string | null;
  phoneHref: string | null;
  whatsappDisplay: string | null;
  workshopWhatsappDisplay: string | null;
  workshopWhatsappNumber: string | null;
  websiteUrl: string;
  currency: string;
  countryEn: string;
  countryAr: string;
  policyVersion: string;
}

/**
 * Builds the legal-page company view from DB settings while preserving
 * explicit `[TODO: ...]` markers for missing mandatory legal fields
 * (legalName, ssmNumber, addressEn, addressAr) so nothing is ever fabricated.
 */
export function resolveLegalCompanyFromSettings(
  settings: CompanySettingsData
): ResolvedLegalCompany {
  const email = settings.email?.trim() || null;
  const dpoEmail = settings.dpoEmail?.trim() || email;
  const phoneDisplay = settings.phoneNumber?.trim() || null;
  const workshopDisplay = settings.workshopWhatsappNumber?.trim() || null;

  const addressEn = settings.addressEn?.trim() || legalConfig.company.addressEn;
  const addressAr = settings.addressAr?.trim() || legalConfig.company.addressAr;

  return {
    brandNameEn: settings.brandNameEn || siteConfig.brand.nameEn,
    brandNameAr: settings.brandNameAr || siteConfig.brand.nameAr,
    legalName: settings.legalName?.trim() || legalConfig.company.legalName,
    ssmNumber: settings.ssmNumber?.trim() || legalConfig.company.ssmNumber,
    addressEn,
    addressAr,
    googleMapsHref: buildGoogleMapsHref({
      googleMapsUrl: settings.googleMapsUrl,
      latitude: settings.latitude,
      longitude: settings.longitude,
      addressEn,
      addressAr,
    }),
    email,
    dpoEmail,
    phoneDisplay,
    phoneHref: buildTelHref(phoneDisplay),
    whatsappDisplay: settings.whatsappNumber?.trim() || null,
    workshopWhatsappDisplay: workshopDisplay,
    workshopWhatsappNumber: workshopDisplay,
    websiteUrl: SITE_URL,
    currency: DEFAULT_CURRENCY,
    countryEn: settings.country?.trim() || legalConfig.company.countryEn,
    countryAr:
      settings.country?.trim() && settings.country.trim().toLowerCase() !== 'malaysia'
        ? settings.country.trim()
        : legalConfig.company.countryAr,
    policyVersion: settings.policyVersion?.trim() || POLICY_VERSION,
  };
}
