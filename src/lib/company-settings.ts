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

  const legalAddressEn = cleanSeedLegalValue(process.env.NEXT_PUBLIC_COMPANY_ADDRESS_EN);
  const legalAddressAr = cleanSeedLegalValue(process.env.NEXT_PUBLIC_COMPANY_ADDRESS_AR);

  return {
    brandNameEn: siteConfig.brand.nameEn,
    brandNameAr: siteConfig.brand.nameAr,
    legalName: cleanSeedLegalValue(process.env.NEXT_PUBLIC_COMPANY_LEGAL_NAME),
    ssmNumber: cleanSeedLegalValue(process.env.NEXT_PUBLIC_COMPANY_SSM_NO),
    shortDescriptionEn:
      'Al Rayees Motors is your full-service automotive hub in Malaysia—offering reliable short-term and long-term car rental, corporate leasing, and certified repair & maintenance workshop services.',
    shortDescriptionAr:
      'الريس موتورز هي مركزك المتكامل للسيارات في ماليزيا — نقدم تأجير السيارات قصير وطويل الأجل وتأجير الشركات، إلى جانب ورشة معتمدة للإصلاح والصيانة.',
    whatsappNumber: rawWhatsapp ? normalizePhoneToE164(rawWhatsapp, '+60') : null,
    workshopWhatsappNumber: rawWorkshopWhatsapp
      ? normalizePhoneToE164(rawWorkshopWhatsapp, '+60')
      : null,
    phoneNumber: rawPhone ? normalizePhoneToE164(rawPhone, '+60') : null,
    email: rawEmail || null,
    dpoEmail: rawDpo,
    addressEn: legalAddressEn ?? siteConfig.contact.address.fullEn,
    addressAr: legalAddressAr ?? siteConfig.contact.address.fullAr,
    city: 'Kuala Lumpur',
    state: null,
    country: legalConfig.company.countryEn,
    googleMapsUrl: null,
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

function mapRowToSettings(row: CompanySettings): CompanySettingsData {
  return {
    brandNameEn: row.brandNameEn,
    brandNameAr: row.brandNameAr,
    legalName: row.legalName ?? null,
    ssmNumber: row.ssmNumber ?? null,
    shortDescriptionEn: row.shortDescriptionEn ?? null,
    shortDescriptionAr: row.shortDescriptionAr ?? null,
    whatsappNumber: row.whatsappNumber ?? null,
    workshopWhatsappNumber: row.workshopWhatsappNumber ?? null,
    phoneNumber: row.phoneNumber ?? null,
    email: row.email ?? null,
    dpoEmail: row.dpoEmail ?? null,
    addressEn: row.addressEn ?? null,
    addressAr: row.addressAr ?? null,
    city: row.city ?? null,
    state: row.state ?? null,
    country: row.country ?? null,
    googleMapsUrl: row.googleMapsUrl ?? null,
    latitude: row.latitude ?? null,
    longitude: row.longitude ?? null,
    businessHoursEn: row.businessHoursEn ?? null,
    businessHoursAr: row.businessHoursAr ?? null,
    facebookUrl: row.facebookUrl ?? null,
    instagramUrl: row.instagramUrl ?? null,
    twitterUrl: row.twitterUrl ?? null,
    tiktokUrl: row.tiktokUrl ?? null,
    youtubeUrl: row.youtubeUrl ?? null,
    logoUrl: row.logoUrl ?? null,
    logoDarkUrl: row.logoDarkUrl ?? null,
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
  ['public-company-settings'],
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

  return {
    brandNameEn: settings.brandNameEn || siteConfig.brand.nameEn,
    brandNameAr: settings.brandNameAr || siteConfig.brand.nameAr,
    legalName: settings.legalName?.trim() || legalConfig.company.legalName,
    ssmNumber: settings.ssmNumber?.trim() || legalConfig.company.ssmNumber,
    addressEn: settings.addressEn?.trim() || legalConfig.company.addressEn,
    addressAr: settings.addressAr?.trim() || legalConfig.company.addressAr,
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
