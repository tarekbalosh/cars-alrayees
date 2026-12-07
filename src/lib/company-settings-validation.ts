import type { Locale } from '@/i18n/config';

export interface CompanySettingsData {
  brandNameEn: string;
  brandNameAr: string;
  legalName: string | null;
  ssmNumber: string | null;
  shortDescriptionEn: string | null;
  shortDescriptionAr: string | null;
  whatsappNumber: string | null;
  workshopWhatsappNumber: string | null;
  phoneNumber: string | null;
  email: string | null;
  dpoEmail: string | null;
  addressEn: string | null;
  addressAr: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  googleMapsUrl: string | null;
  latitude: number | null;
  longitude: number | null;
  businessHoursEn: string | null;
  businessHoursAr: string | null;
  facebookUrl: string | null;
  instagramUrl: string | null;
  twitterUrl: string | null;
  tiktokUrl: string | null;
  youtubeUrl: string | null;
  logoUrl: string | null;
  logoDarkUrl: string | null;
  faviconUrl: string | null;
  policyVersion: string;
  updatedAt: string | null;
  updatedBy: string | null;
}

export type CompanySettingsFieldKey =
  | 'brandNameEn'
  | 'brandNameAr'
  | 'legalName'
  | 'ssmNumber'
  | 'shortDescriptionEn'
  | 'shortDescriptionAr'
  | 'whatsappNumber'
  | 'workshopWhatsappNumber'
  | 'phoneNumber'
  | 'email'
  | 'dpoEmail'
  | 'addressEn'
  | 'addressAr'
  | 'city'
  | 'state'
  | 'country'
  | 'googleMapsUrl'
  | 'latitude'
  | 'longitude'
  | 'businessHoursEn'
  | 'businessHoursAr'
  | 'facebookUrl'
  | 'instagramUrl'
  | 'twitterUrl'
  | 'tiktokUrl'
  | 'youtubeUrl'
  | 'logoUrl'
  | 'logoDarkUrl'
  | 'faviconUrl';

export const TRACKED_COMPANY_FIELDS: readonly CompanySettingsFieldKey[] = [
  'brandNameEn',
  'brandNameAr',
  'shortDescriptionEn',
  'shortDescriptionAr',
  'logoUrl',
  'logoDarkUrl',
  'faviconUrl',
  'whatsappNumber',
  'workshopWhatsappNumber',
  'phoneNumber',
  'email',
  'dpoEmail',
  'addressEn',
  'addressAr',
  'city',
  'state',
  'country',
  'googleMapsUrl',
  'latitude',
  'longitude',
  'businessHoursEn',
  'businessHoursAr',
  'facebookUrl',
  'instagramUrl',
  'twitterUrl',
  'tiktokUrl',
  'youtubeUrl',
  'legalName',
  'ssmNumber',
] as const;

export const LEGAL_SENSITIVE_FIELDS: readonly CompanySettingsFieldKey[] = [
  'legalName',
  'ssmNumber',
  'addressEn',
  'addressAr',
] as const;

export const COMPANY_FIELD_MAX_LENGTHS: Record<string, number> = {
  brandNameEn: 80,
  brandNameAr: 80,
  legalName: 160,
  ssmNumber: 60,
  shortDescriptionEn: 400,
  shortDescriptionAr: 400,
  whatsappNumber: 20,
  workshopWhatsappNumber: 20,
  phoneNumber: 20,
  email: 160,
  dpoEmail: 160,
  addressEn: 300,
  addressAr: 300,
  city: 80,
  state: 80,
  country: 80,
  googleMapsUrl: 500,
  businessHoursEn: 500,
  businessHoursAr: 500,
  facebookUrl: 300,
  instagramUrl: 300,
  twitterUrl: 300,
  tiktokUrl: 300,
  youtubeUrl: 300,
  logoUrl: 300,
  logoDarkUrl: 300,
  faviconUrl: 300,
};

export interface CountryDialOption {
  code: string;
  dialCode: string;
  labelEn: string;
  labelAr: string;
}

export const COUNTRY_DIAL_OPTIONS: readonly CountryDialOption[] = [
  { code: 'MY', dialCode: '+60', labelEn: 'Malaysia (+60)', labelAr: 'ماليزيا (+60)' },
  { code: 'SG', dialCode: '+65', labelEn: 'Singapore (+65)', labelAr: 'سنغافورة (+65)' },
  { code: 'SA', dialCode: '+966', labelEn: 'Saudi Arabia (+966)', labelAr: 'السعودية (+966)' },
  { code: 'AE', dialCode: '+971', labelEn: 'UAE (+971)', labelAr: 'الإمارات (+971)' },
  { code: 'KW', dialCode: '+965', labelEn: 'Kuwait (+965)', labelAr: 'الكويت (+965)' },
  { code: 'QA', dialCode: '+974', labelEn: 'Qatar (+974)', labelAr: 'قطر (+974)' },
  { code: 'BH', dialCode: '+973', labelEn: 'Bahrain (+973)', labelAr: 'البحرين (+973)' },
  { code: 'OM', dialCode: '+968', labelEn: 'Oman (+968)', labelAr: 'عُمان (+968)' },
  { code: 'EG', dialCode: '+20', labelEn: 'Egypt (+20)', labelAr: 'مصر (+20)' },
  { code: 'JO', dialCode: '+962', labelEn: 'Jordan (+962)', labelAr: 'الأردن (+962)' },
  { code: 'ID', dialCode: '+62', labelEn: 'Indonesia (+62)', labelAr: 'إندونيسيا (+62)' },
  { code: 'GB', dialCode: '+44', labelEn: 'United Kingdom (+44)', labelAr: 'بريطانيا (+44)' },
  { code: 'US', dialCode: '+1', labelEn: 'United States (+1)', labelAr: 'الولايات المتحدة (+1)' },
] as const;

export const ALLOWED_BRAND_ASSETS = {
  logos: [
    { value: '/images/brand/al-rayees-sdn-logo-nav.webp', label: 'Navigation Logo (Default)' },
    { value: '/images/brand/al-rayees-sdn-logo.webp', label: 'Full Primary Logo' },
    { value: '/images/brand/al-rayees-sdn-mark.webp', label: 'Brand Mark' },
  ],
  darkLogos: [
    { value: '/images/brand/al-rayees-sdn-logo-on-dark.webp', label: 'On-Dark Logo (Default)' },
    { value: '/images/brand/al-rayees-sdn-logo.webp', label: 'Full Primary Logo' },
    { value: '/images/brand/al-rayees-sdn-mark.webp', label: 'Brand Mark' },
  ],
  favicons: [
    { value: '/favicon.ico', label: 'Default Favicon (.ico)' },
    { value: '/images/brand/icon-192.png', label: 'Brand Icon 192×192 (PNG)' },
    { value: '/images/brand/icon-512.png', label: 'Brand Icon 512×512 (PNG)' },
  ],
} as const;

export type CompanyValidationErrorCode =
  | 'REQUIRED'
  | 'TOO_LONG'
  | 'HTML_NOT_ALLOWED'
  | 'INVALID_PHONE'
  | 'INVALID_EMAIL'
  | 'INVALID_HTTPS_URL'
  | 'INVALID_PLATFORM_DOMAIN'
  | 'INVALID_COORDINATE'
  | 'INCOMPLETE_COORDINATES'
  | 'INVALID_ASSET_PATH';

const HTML_OR_SCRIPT_PATTERN =
  /<\s*\/?\s*[a-z!/?][^>]*>|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|on[a-z]+\s*=/i;

const E164_PATTERN = /^\+[1-9]\d{7,14}$/;
const EMAIL_PATTERN = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;

/**
 * Strips invisible control characters (except newline/tab when multiline is allowed)
 * and trims outer whitespace.
 */
export function cleanPlainText(value: string, multiline = false): string {
  const withoutNulls = value.replace(/\u0000/g, '');
  if (multiline) {
    return withoutNulls
      .replace(/\r\n/g, '\n')
      .replace(/[^\S\n\t]+/g, ' ')
      .replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .split('\n')
      .map((line) => line.trim())
      .join('\n')
      .trim();
  }
  return withoutNulls
    .replace(/[\u0001-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function containsHtmlOrScript(value: string): boolean {
  if (HTML_OR_SCRIPT_PATTERN.test(value)) return true;
  // Also reject raw angle-bracket HTML-like fragments such as "<script" or "</div>"
  if (/<[a-z/!]/i.test(value)) return true;
  return false;
}

/**
 * Cleans spaces, dashes, parentheses, and dots from a phone/WhatsApp number
 * and normalizes it into strict E.164 format (+<country><number>).
 * Converts leading `00` to `+`, or prepends `defaultDialCode` if missing `+`.
 */
export function normalizePhoneToE164(
  raw: string,
  defaultDialCode = '+60'
): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // Remove common visual separators: spaces, hyphens, parentheses, dots
  let cleaned = trimmed.replace(/[\s\-().\u00A0]/g, '');

  // Convert international prefix 00 to +
  if (cleaned.startsWith('00')) {
    cleaned = `+${cleaned.slice(2)}`;
  }

  // If no leading +, prepend default country dial code
  if (!cleaned.startsWith('+')) {
    const dialDigits = defaultDialCode.replace(/[^\d]/g, '');
    if (cleaned.startsWith('0')) {
      cleaned = `+${dialDigits}${cleaned.slice(1)}`;
    } else if (dialDigits && cleaned.startsWith(dialDigits) && cleaned.length >= dialDigits.length + 7) {
      cleaned = `+${cleaned}`;
    } else {
      cleaned = `+${dialDigits}${cleaned}`;
    }
  }

  // Keep leading + and digits only
  const normalized = `+${cleaned.slice(1).replace(/[^\d]/g, '')}`;
  return normalized === '+' ? '' : normalized;
}

export function isValidE164Phone(value: string): boolean {
  return E164_PATTERN.test(value);
}

/**
 * Splits an E.164 number into a matching dial code from COUNTRY_DIAL_OPTIONS and local digits.
 */
export function splitPhoneByDialCode(
  phone: string,
  fallbackDialCode = '+60'
): { dialCode: string; localNumber: string } {
  const trimmed = phone.trim();
  if (!trimmed) {
    return { dialCode: fallbackDialCode, localNumber: '' };
  }

  const normalized = trimmed.startsWith('+')
    ? `+${trimmed.slice(1).replace(/[^\d]/g, '')}`
    : trimmed.replace(/[^\d]/g, '');

  // Sort longest dial code first so +966 matches before +9, etc.
  const sorted = [...COUNTRY_DIAL_OPTIONS].sort(
    (a, b) => b.dialCode.length - a.dialCode.length
  );

  for (const opt of sorted) {
    if (normalized.startsWith(opt.dialCode)) {
      return {
        dialCode: opt.dialCode,
        localNumber: normalized.slice(opt.dialCode.length),
      };
    }
  }

  return {
    dialCode: fallbackDialCode,
    localNumber: normalized.replace(/^\+/, ''),
  };
}

export type SocialPlatform =
  | 'facebook'
  | 'instagram'
  | 'twitter'
  | 'tiktok'
  | 'youtube'
  | 'googleMaps';

const PLATFORM_DOMAIN_ALLOWLIST: Record<SocialPlatform, readonly string[]> = {
  facebook: ['facebook.com', 'www.facebook.com', 'm.facebook.com', 'fb.com', 'www.fb.com'],
  instagram: ['instagram.com', 'www.instagram.com'],
  twitter: ['x.com', 'www.x.com', 'twitter.com', 'www.twitter.com'],
  tiktok: ['tiktok.com', 'www.tiktok.com', 'm.tiktok.com'],
  youtube: ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'],
  googleMaps: [
    'maps.google.com',
    'www.google.com',
    'google.com',
    'maps.app.goo.gl',
    'goo.gl',
    'share.google',
    'g.page',
  ],
};

export function validatePlatformUrl(
  raw: string,
  platform: SocialPlatform
):
  | { valid: true; normalized: string }
  | { valid: false; errorCode: CompanyValidationErrorCode } {
  const cleaned = raw.trim();
  if (!cleaned) {
    return { valid: true, normalized: '' };
  }
  if (containsHtmlOrScript(cleaned)) {
    return { valid: false, errorCode: 'HTML_NOT_ALLOWED' };
  }

  let parsed: URL;
  try {
    parsed = new URL(cleaned);
  } catch {
    return { valid: false, errorCode: 'INVALID_HTTPS_URL' };
  }

  if (parsed.protocol !== 'https:') {
    return { valid: false, errorCode: 'INVALID_HTTPS_URL' };
  }

  const hostname = parsed.hostname.toLowerCase();
  const allowedHosts = PLATFORM_DOMAIN_ALLOWLIST[platform];
  if (!allowedHosts.includes(hostname)) {
    return { valid: false, errorCode: 'INVALID_PLATFORM_DOMAIN' };
  }

  // For generic google.com / goo.gl hosts, require a /maps path
  if (
    platform === 'googleMaps' &&
    (hostname === 'www.google.com' || hostname === 'google.com' || hostname === 'goo.gl')
  ) {
    if (!parsed.pathname.toLowerCase().startsWith('/maps')) {
      return { valid: false, errorCode: 'INVALID_PLATFORM_DOMAIN' };
    }
  }

  if (
    platform === 'googleMaps' &&
    (hostname === 'share.google' || hostname === 'g.page' || hostname === 'maps.app.goo.gl')
  ) {
    if (!parsed.pathname || parsed.pathname === '/') {
      return { valid: false, errorCode: 'INVALID_PLATFORM_DOMAIN' };
    }
  }

  return { valid: true, normalized: parsed.toString() };
}

export function validateAssetPath(
  raw: string
):
  | { valid: true; normalized: string }
  | { valid: false; errorCode: CompanyValidationErrorCode } {
  const cleaned = raw.trim();
  if (!cleaned) {
    return { valid: true, normalized: '' };
  }
  if (containsHtmlOrScript(cleaned)) {
    return { valid: false, errorCode: 'HTML_NOT_ALLOWED' };
  }
  if (cleaned.length > COMPANY_FIELD_MAX_LENGTHS.logoUrl) {
    return { valid: false, errorCode: 'TOO_LONG' };
  }

  // Allow safe relative storage paths inside /images/ or root icon files
  if (cleaned.startsWith('/')) {
    if (cleaned.includes('..') || cleaned.includes('\\') || /\s/.test(cleaned)) {
      return { valid: false, errorCode: 'INVALID_ASSET_PATH' };
    }
    const allowedLocal =
      /^\/images\/[a-zA-Z0-9/_-]+\.(?:webp|png|jpg|jpeg|ico|svg)$/i.test(cleaned) ||
      /^\/(?:favicon\.ico|icon\.png|apple-icon\.png)$/i.test(cleaned);
    if (!allowedLocal) {
      return { valid: false, errorCode: 'INVALID_ASSET_PATH' };
    }
    return { valid: true, normalized: cleaned };
  }

  // Allow HTTPS Cloudinary URLs from the existing media store
  try {
    const parsed = new URL(cleaned);
    if (
      parsed.protocol === 'https:' &&
      parsed.hostname.toLowerCase() === 'res.cloudinary.com'
    ) {
      return { valid: true, normalized: parsed.toString() };
    }
  } catch {
    // Fall through to invalid
  }

  return { valid: false, errorCode: 'INVALID_ASSET_PATH' };
}

export interface CompanySettingsInput {
  brandNameEn?: unknown;
  brandNameAr?: unknown;
  legalName?: unknown;
  ssmNumber?: unknown;
  shortDescriptionEn?: unknown;
  shortDescriptionAr?: unknown;
  whatsappNumber?: unknown;
  workshopWhatsappNumber?: unknown;
  phoneNumber?: unknown;
  email?: unknown;
  dpoEmail?: unknown;
  addressEn?: unknown;
  addressAr?: unknown;
  city?: unknown;
  state?: unknown;
  country?: unknown;
  googleMapsUrl?: unknown;
  latitude?: unknown;
  longitude?: unknown;
  businessHoursEn?: unknown;
  businessHoursAr?: unknown;
  facebookUrl?: unknown;
  instagramUrl?: unknown;
  twitterUrl?: unknown;
  tiktokUrl?: unknown;
  youtubeUrl?: unknown;
  logoUrl?: unknown;
  logoDarkUrl?: unknown;
  faviconUrl?: unknown;
}

export type ValidatedCompanySettingsPayload = Omit<
  CompanySettingsData,
  'policyVersion' | 'updatedAt' | 'updatedBy'
>;

export interface CompanySettingsValidationResult {
  valid: boolean;
  data?: ValidatedCompanySettingsPayload;
  fieldErrors: Partial<Record<CompanySettingsFieldKey, CompanyValidationErrorCode>>;
}

function asString(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

function parseOptionalCoordinate(
  value: unknown,
  min: number,
  max: number
): { valid: true; num: number | null } | { valid: false } {
  if (value === null || value === undefined) {
    return { valid: true, num: null };
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return { valid: true, num: null };
    if (!/^-?\d+(?:\.\d+)?$/.test(trimmed)) return { valid: false };
    const parsed = Number.parseFloat(trimmed);
    if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
      return { valid: false };
    }
    return { valid: true, num: Number(parsed.toFixed(6)) };
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < min || value > max) {
      return { valid: false };
    }
    return { valid: true, num: Number(value.toFixed(6)) };
  }
  return { valid: false };
}

/**
 * Strictly validates and sanitizes all company settings fields.
 * Shared between client-side form checks and server-side API enforcement.
 */
export function validateCompanySettingsInput(
  input: CompanySettingsInput
): CompanySettingsValidationResult {
  const fieldErrors: Partial<Record<CompanySettingsFieldKey, CompanyValidationErrorCode>> = {};

  const validateText = (
    key: CompanySettingsFieldKey,
    raw: unknown,
    options: { required?: boolean; multiline?: boolean } = {}
  ): string | null => {
    const str = asString(raw);
    if (containsHtmlOrScript(str)) {
      fieldErrors[key] = 'HTML_NOT_ALLOWED';
      return null;
    }
    const cleaned = cleanPlainText(str, options.multiline);
    if (!cleaned) {
      if (options.required) {
        fieldErrors[key] = 'REQUIRED';
      }
      return null;
    }
    const maxLen = COMPANY_FIELD_MAX_LENGTHS[key] ?? 300;
    if (cleaned.length > maxLen) {
      fieldErrors[key] = 'TOO_LONG';
      return null;
    }
    return cleaned;
  };

  const validatePhone = (
    key: 'whatsappNumber' | 'workshopWhatsappNumber' | 'phoneNumber',
    raw: unknown
  ): string | null => {
    const str = asString(raw).trim();
    if (!str) return null;
    if (containsHtmlOrScript(str)) {
      fieldErrors[key] = 'HTML_NOT_ALLOWED';
      return null;
    }
    // Reject letters or unexpected symbols before normalization
    if (/[^0-9+\s\-().\u00A0]/.test(str)) {
      fieldErrors[key] = 'INVALID_PHONE';
      return null;
    }
    const normalized = normalizePhoneToE164(str, '+60');
    if (!isValidE164Phone(normalized)) {
      fieldErrors[key] = 'INVALID_PHONE';
      return null;
    }
    return normalized;
  };

  const validateEmailField = (
    key: 'email' | 'dpoEmail',
    raw: unknown
  ): string | null => {
    const str = asString(raw).trim();
    if (!str) return null;
    if (containsHtmlOrScript(str)) {
      fieldErrors[key] = 'HTML_NOT_ALLOWED';
      return null;
    }
    const normalized = str.toLowerCase();
    if (normalized.length > COMPANY_FIELD_MAX_LENGTHS[key]) {
      fieldErrors[key] = 'TOO_LONG';
      return null;
    }
    if (!EMAIL_PATTERN.test(normalized)) {
      fieldErrors[key] = 'INVALID_EMAIL';
      return null;
    }
    return normalized;
  };

  const validateSocial = (
    key:
      | 'facebookUrl'
      | 'instagramUrl'
      | 'twitterUrl'
      | 'tiktokUrl'
      | 'youtubeUrl'
      | 'googleMapsUrl',
    platform: SocialPlatform,
    raw: unknown
  ): string | null => {
    const str = asString(raw).trim();
    if (!str) return null;
    if (str.length > COMPANY_FIELD_MAX_LENGTHS[key]) {
      fieldErrors[key] = 'TOO_LONG';
      return null;
    }
    const res = validatePlatformUrl(str, platform);
    if (!res.valid) {
      fieldErrors[key] = res.errorCode;
      return null;
    }
    return res.normalized || null;
  };

  const validateAsset = (
    key: 'logoUrl' | 'logoDarkUrl' | 'faviconUrl',
    raw: unknown
  ): string | null => {
    const str = asString(raw).trim();
    if (!str) return null;
    const res = validateAssetPath(str);
    if (!res.valid) {
      fieldErrors[key] = res.errorCode;
      return null;
    }
    return res.normalized || null;
  };

  const brandNameEn = validateText('brandNameEn', input.brandNameEn, { required: true }) ?? '';
  const brandNameAr = validateText('brandNameAr', input.brandNameAr, { required: true }) ?? '';
  const legalName = validateText('legalName', input.legalName);
  const ssmNumber = validateText('ssmNumber', input.ssmNumber);
  const shortDescriptionEn = validateText('shortDescriptionEn', input.shortDescriptionEn, {
    multiline: true,
  });
  const shortDescriptionAr = validateText('shortDescriptionAr', input.shortDescriptionAr, {
    multiline: true,
  });

  const whatsappNumber = validatePhone('whatsappNumber', input.whatsappNumber);
  const workshopWhatsappNumber = validatePhone(
    'workshopWhatsappNumber',
    input.workshopWhatsappNumber
  );
  const phoneNumber = validatePhone('phoneNumber', input.phoneNumber);

  const email = validateEmailField('email', input.email);
  const dpoEmail = validateEmailField('dpoEmail', input.dpoEmail);

  const addressEn = validateText('addressEn', input.addressEn, { multiline: true });
  const addressAr = validateText('addressAr', input.addressAr, { multiline: true });
  const city = validateText('city', input.city);
  const state = validateText('state', input.state);
  const country = validateText('country', input.country);

  const googleMapsUrl = validateSocial('googleMapsUrl', 'googleMaps', input.googleMapsUrl);

  const latRes = parseOptionalCoordinate(input.latitude, -90, 90);
  const lngRes = parseOptionalCoordinate(input.longitude, -180, 180);
  let latitude: number | null = null;
  let longitude: number | null = null;

  if (!latRes.valid) {
    fieldErrors.latitude = 'INVALID_COORDINATE';
  } else {
    latitude = latRes.num;
  }
  if (!lngRes.valid) {
    fieldErrors.longitude = 'INVALID_COORDINATE';
  } else {
    longitude = lngRes.num;
  }

  if (latRes.valid && lngRes.valid) {
    if ((latitude !== null && longitude === null) || (latitude === null && longitude !== null)) {
      if (latitude === null) fieldErrors.latitude = 'INCOMPLETE_COORDINATES';
      if (longitude === null) fieldErrors.longitude = 'INCOMPLETE_COORDINATES';
    }
  }

  const businessHoursEn = validateText('businessHoursEn', input.businessHoursEn, {
    multiline: true,
  });
  const businessHoursAr = validateText('businessHoursAr', input.businessHoursAr, {
    multiline: true,
  });

  const facebookUrl = validateSocial('facebookUrl', 'facebook', input.facebookUrl);
  const instagramUrl = validateSocial('instagramUrl', 'instagram', input.instagramUrl);
  const twitterUrl = validateSocial('twitterUrl', 'twitter', input.twitterUrl);
  const tiktokUrl = validateSocial('tiktokUrl', 'tiktok', input.tiktokUrl);
  const youtubeUrl = validateSocial('youtubeUrl', 'youtube', input.youtubeUrl);

  const logoUrl = validateAsset('logoUrl', input.logoUrl);
  const logoDarkUrl = validateAsset('logoDarkUrl', input.logoDarkUrl);
  const faviconUrl = validateAsset('faviconUrl', input.faviconUrl);

  if (Object.keys(fieldErrors).length > 0) {
    return { valid: false, fieldErrors };
  }

  return {
    valid: true,
    fieldErrors: {},
    data: {
      brandNameEn,
      brandNameAr,
      legalName,
      ssmNumber,
      shortDescriptionEn,
      shortDescriptionAr,
      whatsappNumber,
      workshopWhatsappNumber,
      phoneNumber,
      email,
      dpoEmail,
      addressEn,
      addressAr,
      city,
      state,
      country,
      googleMapsUrl,
      latitude,
      longitude,
      businessHoursEn,
      businessHoursAr,
      facebookUrl,
      instagramUrl,
      twitterUrl,
      tiktokUrl,
      youtubeUrl,
      logoUrl,
      logoDarkUrl,
      faviconUrl,
    },
  };
}

/**
 * Increments a semantic date-based policy version string (`YYYY-MM-DD-vN`)
 * whenever legal company details change.
 */
export function bumpPolicyVersion(
  currentVersion: string,
  now: Date = new Date()
): string {
  const datePart = now.toISOString().slice(0, 10);
  const match = /-v(\d+)$/i.exec(currentVersion.trim());
  const nextNum = match ? Number.parseInt(match[1], 10) + 1 : 2;
  return `${datePart}-v${nextNum}`;
}

/**
 * Builds a wa.me URL from an E.164 or digit string; returns null if empty/invalid.
 */
export function buildWhatsAppUrl(
  phone: string | null | undefined,
  message?: string
): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.length < 8) return null;
  if (!message) {
    return `https://wa.me/${digits}`;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/**
 * Builds a `tel:` href from a phone number; returns null if empty.
 */
export function buildTelHref(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const cleaned = phone.replace(/[\s\-()]/g, '').trim();
  if (!cleaned || cleaned.replace(/[^\d]/g, '').length < 7) return null;
  return `tel:${cleaned}`;
}

/**
 * Builds a `mailto:` href from an email; returns null if empty.
 */
export function buildMailtoHref(email: string | null | undefined): string | null {
  if (!email?.trim()) return null;
  return `mailto:${email.trim()}`;
}

/**
 * Resolves a public Google Maps link from `googleMapsUrl`, `latitude`/`longitude`,
 * or a configured street address (`addressEn` / `addressAr`). Returns null if none exists.
 */
export function buildGoogleMapsHref(
  settings: Pick<
    CompanySettingsData,
    'googleMapsUrl' | 'latitude' | 'longitude'
  > & {
    addressEn?: string | null;
    addressAr?: string | null;
  }
): string | null {
  if (settings.googleMapsUrl?.trim()) {
    return settings.googleMapsUrl.trim();
  }
  if (
    typeof settings.latitude === 'number' &&
    typeof settings.longitude === 'number' &&
    Number.isFinite(settings.latitude) &&
    Number.isFinite(settings.longitude)
  ) {
    return `https://www.google.com/maps?q=${settings.latitude},${settings.longitude}`;
  }
  const fallbackAddress =
    settings.addressEn?.trim() || settings.addressAr?.trim() || '';
  if (fallbackAddress && !fallbackAddress.includes('[TODO')) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      fallbackAddress
    )}`;
  }
  return null;
}

/**
 * Builds a lightweight, zero-JS-library Google Maps embed URL from coordinates.
 * Returns null if coordinates are not configured.
 */
export function buildGoogleMapsEmbedUrl(
  settings: Pick<CompanySettingsData, 'latitude' | 'longitude'>
): string | null {
  if (
    typeof settings.latitude === 'number' &&
    typeof settings.longitude === 'number' &&
    Number.isFinite(settings.latitude) &&
    Number.isFinite(settings.longitude)
  ) {
    return `https://www.google.com/maps?q=${settings.latitude},${settings.longitude}&z=15&output=embed`;
  }
  return null;
}

export interface ActiveSocialLink {
  platform: 'facebook' | 'instagram' | 'twitter' | 'tiktok' | 'youtube';
  label: string;
  url: string;
}

/**
 * Returns only configured, non-empty HTTPS social links so empty/placeholder icons
 * are automatically hidden from the public UI.
 */
export function getActiveSocialLinks(
  settings: Pick<
    CompanySettingsData,
    'facebookUrl' | 'instagramUrl' | 'twitterUrl' | 'tiktokUrl' | 'youtubeUrl'
  >
): ActiveSocialLink[] {
  const candidates: Array<ActiveSocialLink | null> = [
    settings.facebookUrl
      ? { platform: 'facebook', label: 'Facebook', url: settings.facebookUrl }
      : null,
    settings.instagramUrl
      ? { platform: 'instagram', label: 'Instagram', url: settings.instagramUrl }
      : null,
    settings.twitterUrl
      ? { platform: 'twitter', label: 'X', url: settings.twitterUrl }
      : null,
    settings.tiktokUrl
      ? { platform: 'tiktok', label: 'TikTok', url: settings.tiktokUrl }
      : null,
    settings.youtubeUrl
      ? { platform: 'youtube', label: 'YouTube', url: settings.youtubeUrl }
      : null,
  ];
  return candidates.filter((item): item is ActiveSocialLink => item !== null);
}

/**
 * Formats localized display address, falling back to city/state/country when full address is empty.
 */
export function getLocalizedAddress(
  settings: Pick<
    CompanySettingsData,
    'addressEn' | 'addressAr' | 'city' | 'state' | 'country'
  >,
  lang: Locale
): string | null {
  const primary = lang === 'ar' ? settings.addressAr : settings.addressEn;
  const secondary = lang === 'ar' ? settings.addressEn : settings.addressAr;
  if (primary?.trim()) return primary.trim();
  if (secondary?.trim()) return secondary.trim();
  const parts = [settings.city, settings.state, settings.country]
    .map((p) => p?.trim())
    .filter((p): p is string => Boolean(p));
  return parts.length > 0 ? parts.join(', ') : null;
}

/**
 * Splits multiline business hours into non-empty display lines for the requested locale.
 */
export function getLocalizedBusinessHours(
  settings: Pick<CompanySettingsData, 'businessHoursEn' | 'businessHoursAr'>,
  lang: Locale
): string[] {
  const raw =
    (lang === 'ar' ? settings.businessHoursAr : settings.businessHoursEn) ||
    (lang === 'ar' ? settings.businessHoursEn : settings.businessHoursAr) ||
    '';
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

export function getLocalizedBrandName(
  settings: Pick<CompanySettingsData, 'brandNameEn' | 'brandNameAr'>,
  lang: Locale
): string {
  return lang === 'ar' ? settings.brandNameAr : settings.brandNameEn;
}

export function getLocalizedShortDescription(
  settings: Pick<CompanySettingsData, 'shortDescriptionEn' | 'shortDescriptionAr'>,
  lang: Locale
): string | null {
  const primary =
    lang === 'ar' ? settings.shortDescriptionAr : settings.shortDescriptionEn;
  const secondary =
    lang === 'ar' ? settings.shortDescriptionEn : settings.shortDescriptionAr;
  return primary?.trim() || secondary?.trim() || null;
}
