export const SITE_NAME = 'AL RAYEES SDN. BHD.';
export const SITE_NAME_AR = 'AL RAYEES SDN. BHD.';
export const DEFAULT_CURRENCY = 'MYR';
export const CANONICAL_SITE_URL = 'https://www.alrayeesautocare.com';

/**
 * Resolves the canonical public HTTPS website URL.
 * Ignores localhost, loopback, or non-HTTPS development URLs so legal pages
 * (Terms, Privacy, Refund), sitemaps, and metadata never display `http://localhost:3000`.
 */
export function resolveCanonicalSiteUrl(
  ...candidates: Array<string | undefined | null>
): string {
  for (const raw of candidates) {
    const trimmed = raw?.trim().replace(/\/+$/, '');
    if (!trimmed) continue;
    try {
      const parsed = new URL(trimmed);
      const host = parsed.hostname.toLowerCase();
      const isLocal =
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host === '0.0.0.0' ||
        host === '::1' ||
        host.endsWith('.local');
      if (parsed.protocol === 'https:' && !isLocal) {
        return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
      }
    } catch {
      continue;
    }
  }
  return CANONICAL_SITE_URL;
}

export const SITE_URL = resolveCanonicalSiteUrl(
  process.env.NEXT_PUBLIC_SITE_URL,
  process.env.NEXT_PUBLIC_APP_URL
);

export const TRANSMISSION_LABELS = {
  ar: { AUTOMATIC: 'أوتوماتيك', MANUAL: 'يدوي' },
  en: { AUTOMATIC: 'Automatic', MANUAL: 'Manual' },
} as const;

export const FUEL_TYPE_LABELS = {
  ar: { PETROL: 'بنزين', DIESEL: 'ديزل', HYBRID: 'هايبرد', ELECTRIC: 'كهربائي' },
  en: { PETROL: 'Petrol', DIESEL: 'Diesel', HYBRID: 'Hybrid', ELECTRIC: 'Electric' },
} as const;

export const RENTAL_PERIOD_LABELS = {
  ar: { DAILY: 'يومي', WEEKLY: 'أسبوعي', MONTHLY: 'شهري' },
  en: { DAILY: 'Daily', WEEKLY: 'Weekly', MONTHLY: 'Monthly' },
} as const;
