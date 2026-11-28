import { revalidatePath, revalidateTag } from 'next/cache';

export const CACHE_TAGS = {
  cars: 'cars',
  categories: 'categories',
  settings: 'settings',
  companySettings: 'company-settings',
  photoCredits: 'photo-credits',
  sitemap: 'sitemap',
} as const;

export const CACHE_TTL_SECONDS = {
  cars: 120, // 2 minutes
  categories: 300, // 5 minutes
  carDetail: 120, // 2 minutes
  companySettings: 600, // 10 minutes
  photoCredits: 300, // 5 minutes
  sitemap: 300, // 5 minutes
} as const;

export function getCarCacheTag(slug: string): string {
  return `car:${slug}`;
}

function safeRevalidateTag(tag: string) {
  try {
    // Next.js 16 two-argument signature: { expire: 0 } ensures immediate invalidation
    revalidateTag(tag, { expire: 0 });
  } catch {
    // Allow calling actions cleanly outside Next.js request context (e.g. unit tests)
  }
}

function safeRevalidatePath(path: string, type?: 'page' | 'layout') {
  try {
    revalidatePath(path, type);
  } catch {
    // Ignore outside Next.js request context
  }
}

/**
 * Immediately invalidates all public & admin caches affected by car/image mutations.
 */
export function invalidateCarCatalogCache(slug?: string): void {
  safeRevalidateTag(CACHE_TAGS.cars);
  safeRevalidateTag(CACHE_TAGS.photoCredits);
  safeRevalidateTag(CACHE_TAGS.sitemap);
  if (slug) {
    safeRevalidateTag(getCarCacheTag(slug));
  }

  safeRevalidatePath('/[lang]/admin', 'page');
  safeRevalidatePath('/[lang]/admin/cars', 'page');
  safeRevalidatePath('/[lang]/cars', 'page');
  safeRevalidatePath('/[lang]/photo-credits', 'page');
  safeRevalidatePath('/[lang]', 'page');
  if (slug) {
    safeRevalidatePath(`/[lang]/cars/${slug}`, 'page');
  }
}

/**
 * Immediately invalidates all public & admin caches affected by category mutations.
 */
export function invalidateCategoryCatalogCache(): void {
  safeRevalidateTag(CACHE_TAGS.categories);
  safeRevalidateTag(CACHE_TAGS.cars);

  safeRevalidatePath('/[lang]/admin', 'page');
  safeRevalidatePath('/[lang]/admin/categories', 'page');
  safeRevalidatePath('/[lang]/admin/cars', 'page');
  safeRevalidatePath('/[lang]/cars', 'page');
  safeRevalidatePath('/[lang]', 'page');
}

/**
 * Immediately invalidates the cached company settings tag and every public
 * layout/page across all locales so updates appear right away for visitors.
 */
export function invalidateCompanySettingsCache(): void {
  safeRevalidateTag(CACHE_TAGS.companySettings);
  safeRevalidateTag(CACHE_TAGS.settings);

  // Revalidate root [lang] layout and concrete locale layouts
  safeRevalidatePath('/[lang]', 'layout');
  safeRevalidatePath('/en', 'layout');
  safeRevalidatePath('/ar', 'layout');

  const locales = ['en', 'ar'] as const;
  const pagePaths = [
    '',
    '/contact',
    '/about',
    '/services',
    '/cars',
    '/privacy',
    '/terms',
    '/refund-policy',
  ] as const;

  for (const locale of locales) {
    for (const p of pagePaths) {
      safeRevalidatePath(`/${locale}${p}`, 'page');
    }
  }

  safeRevalidatePath('/[lang]/cars/[slug]', 'page');
  safeRevalidatePath('/[lang]/book/[slug]', 'page');
  safeRevalidatePath('/[lang]/payment/[result]', 'page');
  safeRevalidatePath('/manifest.webmanifest', 'page');
}
