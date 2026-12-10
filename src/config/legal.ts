import { DEFAULT_CURRENCY, SITE_URL } from '@/lib/constants';
import { siteConfig } from '@/config/site';
import type { Locale } from '@/i18n/config';

/**
 * Single source of truth for all legal policy metadata, company registration
 * fields, and configurable policy durations/thresholds.
 *
 * Bump POLICY_VERSION whenever any legal policy text changes meaningfully so
 * new bookings record the exact version accepted by the customer.
 */
export const POLICY_VERSION = '2026-12-11-v1';

export const legalConfig = {
  version: POLICY_VERSION,
  lastUpdated: {
    en: 'December 11, 2026',
    ar: '11 ديسمبر 2026',
  },

  /**
   * Company legal details — read from environment variables or verified SSM certificate.
   * Any unresolved field stays explicitly marked with [TODO: ...] so missing
   * information is immediately visible and never silently fabricated.
   */
  company: {
    brandNameEn: siteConfig.brand.nameEn,
    brandNameAr: siteConfig.brand.nameAr,
    legalName:
      process.env.NEXT_PUBLIC_COMPANY_LEGAL_NAME?.trim() ||
      'Al Rayees SDN BHD',
    ssmNumber:
      process.env.NEXT_PUBLIC_COMPANY_SSM_NO?.trim() ||
      '202401023963 (1569812-A)',
    addressEn:
      process.env.NEXT_PUBLIC_COMPANY_ADDRESS_EN?.trim() ||
      siteConfig.contact.address.fullEn ||
      '[TODO: Verified Registered Business Address in Malaysia]',
    addressAr:
      process.env.NEXT_PUBLIC_COMPANY_ADDRESS_AR?.trim() ||
      siteConfig.contact.address.fullAr ||
      '[TODO: العنوان التجاري المسجل المعتمد في ماليزيا]',
    email: process.env.NEXT_PUBLIC_COMPANY_EMAIL?.trim() || siteConfig.contact.email,
    dpoEmail:
      process.env.NEXT_PUBLIC_DPO_EMAIL?.trim() ||
      process.env.NEXT_PUBLIC_COMPANY_EMAIL?.trim() ||
      siteConfig.contact.email,
    phoneDisplay:
      process.env.NEXT_PUBLIC_COMPANY_PHONE?.trim() || siteConfig.contact.phoneDisplay,
    phoneHref: `tel:${(
      process.env.NEXT_PUBLIC_COMPANY_PHONE?.trim() || siteConfig.contact.phoneDisplay
    ).replace(/\s+/g, '')}`,
    workshopWhatsappDisplay: siteConfig.contact.workshopWhatsappDisplay,
    workshopWhatsappNumber: siteConfig.contact.workshopWhatsappNumber,
    websiteUrl: SITE_URL,
    currency: DEFAULT_CURRENCY,
    countryEn: 'Malaysia',
    countryAr: 'ماليزيا',
  },

  /**
   * [REVIEW] Configurable policy durations and thresholds.
   * Every number below is a temporary business-review suggestion tagged [REVIEW]
   * and should be confirmed by management / legal counsel before go-live.
   */
  terms: {
    /** [REVIEW] Hours before scheduled pickup for a full cancellation refund */
    freeCancellationHours: 48,
    /** [REVIEW] Minimum hours before pickup eligible for a partial refund */
    partialRefundMinHours: 24,
    /** [REVIEW] Percentage fee retained for cancellations between 24h and 48h */
    partialCancellationFeePercent: 25,
    /** [REVIEW] Hours from vehicle handover to report condition discrepancies */
    issueReportHours: 24,
    /** [REVIEW] Calendar days for workshop workmanship re-inspection window */
    workshopWarrantyDays: 14,
    /** [REVIEW] Business days to process approved refunds via Fiuu / bank transfer */
    refundProcessingBusinessDays: '7–14',
    /** [REVIEW] Business days to release security deposit after clean vehicle return */
    depositReleaseBusinessDays: '7–14',
    /** Years to retain booking, vehicle sales, invoice, payment, and tax records under Malaysian Income Tax Act 1967 & Companies Act 2016 */
    dataRetentionYears: 7,
    /** Minimum years to retain internal personal data breach & security incident registers under JPDP guidelines */
    breachLogRetentionYears: 2,
    /** Maximum months to retain general non-transactional inquiries and unconfirmed quotes under PDPA Retention Principle */
    inquiryRetentionMonths: 12,
    /** Statutory calendar days to respond to verified PDPA data subject requests */
    pdpaResponseDays: 21,
    /** Maximum hours from becoming aware of a notifiable breach to notify the JPDP Commissioner (PDPA s.12B) */
    breachCommissionerHours: 72,
    /** Maximum days after Commissioner notification to notify affected individuals where significant harm is likely */
    breachSubjectDays: 7,
  },
} as const;

export interface LegalTodoItem {
  field: string;
  envVar: string;
  value: string;
}

export interface LegalCompanySnapshot {
  legalName?: string | null;
  ssmNumber?: string | null;
  addressEn?: string | null;
  addressAr?: string | null;
}

/**
 * Returns any legal company fields that are empty or still contain an unresolved [TODO] marker.
 * Accepts an optional DB-backed company settings snapshot so STRICT_LEGAL_CONFIG
 * and legal TODO checks read live database settings in addition to env/static fallbacks.
 */
export function getUnresolvedLegalTodos(
  companyOverride?: LegalCompanySnapshot
): LegalTodoItem[] {
  const resolveField = (
    overrideVal: string | null | undefined,
    fallbackVal: string
  ): string => {
    if (companyOverride) {
      const trimmed = overrideVal?.trim();
      return trimmed ? trimmed : fallbackVal;
    }
    return fallbackVal;
  };

  const candidates: LegalTodoItem[] = [
    {
      field: 'company.legalName',
      envVar: 'NEXT_PUBLIC_COMPANY_LEGAL_NAME',
      value: resolveField(companyOverride?.legalName, legalConfig.company.legalName),
    },
    {
      field: 'company.ssmNumber',
      envVar: 'NEXT_PUBLIC_COMPANY_SSM_NO',
      value: resolveField(companyOverride?.ssmNumber, legalConfig.company.ssmNumber),
    },
    {
      field: 'company.addressEn',
      envVar: 'NEXT_PUBLIC_COMPANY_ADDRESS_EN',
      value: resolveField(companyOverride?.addressEn, legalConfig.company.addressEn),
    },
    {
      field: 'company.addressAr',
      envVar: 'NEXT_PUBLIC_COMPANY_ADDRESS_AR',
      value: resolveField(companyOverride?.addressAr, legalConfig.company.addressAr),
    },
  ];

  return candidates.filter((item) => !item.value.trim() || item.value.includes('[TODO'));
}

let hasWarnedLegalTodos = false;

/**
 * Guards against silently publishing incomplete legal pages in production.
 * Set STRICT_LEGAL_CONFIG=true in CI/production once all company fields are
 * populated (in DB Company Settings or env vars) to hard-fail builds/renders if any [TODO] remains.
 */
export function assertOrWarnLegalConfig(
  companyOverride?: LegalCompanySnapshot
): LegalTodoItem[] {
  const unresolved = getUnresolvedLegalTodos(companyOverride);
  if (unresolved.length === 0) {
    return unresolved;
  }

  const summary = unresolved
    .map((item) => `${item.field} (${item.envVar})`)
    .join(', ');

  if (
    process.env.NODE_ENV === 'production' &&
    process.env.STRICT_LEGAL_CONFIG === 'true'
  ) {
    throw new Error(
      `Cannot build/serve legal pages in production with unresolved [TODO] fields: ${summary}`
    );
  }

  if (process.env.NODE_ENV === 'production' && !hasWarnedLegalTodos) {
    hasWarnedLegalTodos = true;
    console.warn(
      `[LEGAL CONFIG WARNING] Unresolved [TODO] company fields detected: ${summary}. Configure these in Admin → Settings → Company Details or environment variables before Fiuu review.`
    );
  }

  return unresolved;
}

export function getLegalRoutes(lang: Locale) {
  return {
    refundPolicy: `/${lang}/refund-policy`,
    terms: `/${lang}/terms`,
    privacy: `/${lang}/privacy`,
  } as const;
}

export function isTodoValue(value: string): boolean {
  return value.includes('[TODO');
}
