export const SITE_NAME = 'Al Rayees Motors';
export const SITE_NAME_AR = 'الريس موتورز';
export const DEFAULT_CURRENCY = 'MYR';
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://alrayeesmotors.com';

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
