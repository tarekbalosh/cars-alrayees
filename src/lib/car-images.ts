import type { CarImage, CarImageAngle, CarImageSource } from '@/core/domain';
import type { Locale } from '@/i18n/config';
import { MEDIA_CONFIG } from '@/config/media';

export const CAR_IMAGE_ANGLES: readonly CarImageAngle[] = [
  'FRONT',
  'SIDE',
  'REAR',
  'INTERIOR',
  'DETAIL',
] as const;

export const CAR_IMAGE_SOURCES: readonly CarImageSource[] = [
  'OWN',
  'WIKIMEDIA',
  'PEXELS',
  'UNSPLASH',
  'PIXABAY',
  'LICENSED',
  'AI_GENERATED',
] as const;

export const MIN_RECOMMENDED_CAR_IMAGES = MEDIA_CONFIG.MIN_RECOMMENDED_CAR_IMAGES;
export const MAX_CAR_IMAGES = MEDIA_CONFIG.MAX_CAR_IMAGES;
export const ALLOWED_IMAGE_MIME_TYPES = MEDIA_CONFIG.ALLOWED_IMAGE_MIME_TYPES;
export const MAX_UPLOAD_SIZE_BYTES = MEDIA_CONFIG.MAX_UPLOAD_SIZE_BYTES;
export const MIN_UPLOAD_WIDTH = MEDIA_CONFIG.RECOMMENDED_MIN_WIDTH;
export const MIN_UPLOAD_HEIGHT = MEDIA_CONFIG.RECOMMENDED_MIN_HEIGHT;
export const MIN_ACCEPTED_UPLOAD_WIDTH = MEDIA_CONFIG.MIN_ACCEPTED_WIDTH;
export const MIN_ACCEPTED_UPLOAD_HEIGHT = MEDIA_CONFIG.MIN_ACCEPTED_HEIGHT;

/**
 * Lightweight neutral SVG blur placeholder used as a safe fallback for Next.js
 * `<Image placeholder="blur" />` whenever a specific per-photo `blurDataUrl`
 * has not yet been generated or persisted.
 */
export const DEFAULT_CAR_BLUR_DATA_URL =
  'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxMSIgdmlld0JveD0iMCAwIDE2IDExIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImciIHgxPSIwIiB5MT0iMCIgeDI9IjEiIHkyPSIxIj48c3RvcCBvZmZzZXQ9IjAlIiBzdG9wLWNvbG9yPSIjZTJlOGYwIi8+PHN0b3Agb2Zmc2V0PSIxMDAlIiBzdG9wLWNvbG9yPSIjY2JkNWUxIi8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+PHJlY3Qgd2lkdGg9IjE2IiBoZWlnaHQ9IjExIiBmaWxsPSJ1cmwoI2cpIi8+PC9zdmc+';

export const CAR_IMAGE_ANGLE_LABELS: Record<
  CarImageAngle,
  { en: string; ar: string }
> = {
  FRONT: { en: 'Front View', ar: 'منظر أمامي' },
  SIDE: { en: 'Side Profile', ar: 'منظر جانبي' },
  REAR: { en: 'Rear View', ar: 'منظر خلفي' },
  INTERIOR: { en: 'Interior', ar: 'المقصورة الداخلية' },
  DETAIL: { en: 'Detail', ar: 'تفاصيل إضافية' },
};

export const CAR_IMAGE_SOURCE_LABELS: Record<
  CarImageSource,
  { en: string; ar: string }
> = {
  OWN: { en: 'Own Fleet Photography', ar: 'تصوير أسطولنا الخاص' },
  WIKIMEDIA: { en: 'Wikimedia Commons', ar: 'ويكيميديا كومنز' },
  PEXELS: { en: 'Pexels', ar: 'Pexels' },
  UNSPLASH: { en: 'Unsplash', ar: 'Unsplash' },
  PIXABAY: { en: 'Pixabay', ar: 'Pixabay' },
  LICENSED: { en: 'Licensed', ar: 'مرخّصة' },
  AI_GENERATED: { en: 'AI Generated', ar: 'مولّدة بالذكاء الاصطناعي' },
};

export type CarImageBadgeKind = 'representative' | 'illustrative' | null;

export interface PhotoCreditEntry {
  imageId: string;
  carSlug: string;
  carTitle: string;
  angle: CarImageAngle;
  source: CarImageSource;
  author: string;
  license: string;
  sourceUrl: string | null;
  attributionRequired: boolean;
}

export function getAngleLabel(angle: CarImageAngle, lang: Locale): string {
  return CAR_IMAGE_ANGLE_LABELS[angle]?.[lang] ?? CAR_IMAGE_ANGLE_LABELS.FRONT[lang];
}

export function isValidCarImageAngle(value: unknown): value is CarImageAngle {
  return (
    typeof value === 'string' &&
    (CAR_IMAGE_ANGLES as readonly string[]).includes(value)
  );
}

export function isValidCarImageSource(value: unknown): value is CarImageSource {
  return (
    typeof value === 'string' &&
    (CAR_IMAGE_SOURCES as readonly string[]).includes(value)
  );
}

export function parseCarImageSource(value: string | null | undefined): CarImageSource | null {
  if (!value) return null;
  const normalized = value.trim().toLowerCase().replace(/_/g, '-');
  if (normalized === 'own') return 'OWN';
  if (normalized === 'wikimedia' || normalized === 'wikimedia-commons') return 'WIKIMEDIA';
  if (normalized === 'pexels') return 'PEXELS';
  if (normalized === 'unsplash') return 'UNSPLASH';
  if (normalized === 'pixabay') return 'PIXABAY';
  if (normalized === 'licensed') return 'LICENSED';
  if (normalized === 'ai-generated') return 'AI_GENERATED';
  return null;
}

/**
 * Determines which disclosure badge must appear on a vehicle image:
 * - `null` (no badge) ONLY when the photo is a real own-fleet photograph (`source === 'OWN'` and `!isIllustrative`).
 * - `'illustrative'` for studio illustrative renders (`isIllustrative === true`) or `AI_GENERATED` images.
 * - `'representative'` ("Representative image / صورة تمثيلية") for any third-party/licensed photo
 *   (`WIKIMEDIA`, `PEXELS`, `UNSPLASH`, `PIXABAY`, `LICENSED`) that does not depict the exact fleet unit.
 */
export function getCarImageBadgeKind(
  image: Pick<CarImage, 'isIllustrative' | 'source'> | null | undefined
): CarImageBadgeKind {
  if (!image) return null;
  if (image.isIllustrative || image.source === 'AI_GENERATED') {
    return 'illustrative';
  }
  if (image.source && image.source !== 'OWN') {
    return 'representative';
  }
  return null;
}

export function getCarImageBadgeLabel(
  image: Pick<CarImage, 'isIllustrative' | 'source'> | null | undefined,
  lang: Locale
): string | null {
  const kind = getCarImageBadgeKind(image);
  if (kind === 'representative') {
    return lang === 'ar' ? 'صورة تمثيلية' : 'Representative image';
  }
  if (kind === 'illustrative') {
    return lang === 'ar' ? 'صورة توضيحية' : 'Illustrative image';
  }
  return null;
}

/**
 * Determines whether the "Illustrative image" / "صورة توضيحية" badge must be shown.
 * - Hidden automatically for real own/licensed photos (`isIllustrative === false`).
 * - Always shown for illustrative renders (`isIllustrative === true`).
 * - Always shown for AI-generated images (`source === 'AI_GENERATED'`), even if `isIllustrative === false`.
 */
export function shouldShowIllustrativeBadge(
  image: Pick<CarImage, 'isIllustrative' | 'source'> | null | undefined
): boolean {
  return getCarImageBadgeKind(image) === 'illustrative';
}

/**
 * Collects all approved third-party/attributed car photos across the fleet for `/[lang]/photo-credits`.
 */
export function collectPhotoCredits(
  cars: ReadonlyArray<{
    slug: string;
    brand: string;
    model: string;
    year: number;
    images?: ReadonlyArray<CarImage>;
  }>
): PhotoCreditEntry[] {
  const entries: PhotoCreditEntry[] = [];

  for (const car of cars) {
    const carTitle = `${car.brand} ${car.model} ${car.year}`;
    for (const img of car.images ?? []) {
      const source: CarImageSource = img.source ?? 'OWN';
      const hasExternalSource =
        source === 'WIKIMEDIA' ||
        source === 'PEXELS' ||
        source === 'UNSPLASH' ||
        source === 'PIXABAY' ||
        source === 'LICENSED';

      if (img.isIllustrative) continue;
      if (!hasExternalSource && !img.attributionRequired) continue;

      entries.push({
        imageId: img.id,
        carSlug: car.slug,
        carTitle,
        angle: img.angle,
        source,
        author: img.author?.trim() || 'Unknown',
        license: img.license?.trim() || 'Unspecified',
        sourceUrl: img.sourceUrl?.trim() || null,
        attributionRequired: Boolean(img.attributionRequired),
      });
    }
  }

  return entries.sort((a, b) => a.carTitle.localeCompare(b.carTitle));
}

export function getCarImageBlurDataUrl(
  image?: Pick<CarImage, 'blurDataUrl'> | null
): string {
  const candidate = image?.blurDataUrl?.trim();
  if (candidate && candidate.startsWith('data:image/')) {
    return candidate;
  }
  return DEFAULT_CAR_BLUR_DATA_URL;
}

/**
 * Strict URL allowlist for car images:
 * - Allows local per-car paths under `/images/cars/<slug>/...`
 * - Allows project-hosted Cloudinary uploads (`https://res.cloudinary.com/...`)
 * - Rejects shared `/images/seed/...` placeholders and arbitrary external URLs
 */
export function isAllowedCarImageUrl(url: string, carSlug?: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;

  // Reject shared seed placeholders explicitly
  if (trimmed.startsWith('/images/seed/')) {
    return false;
  }

  // Allow local per-car folder paths
  if (trimmed.startsWith('/images/cars/')) {
    if (trimmed.includes('..')) return false;
    if (carSlug) {
      return trimmed.startsWith(`/images/cars/${carSlug}/`);
    }
    return /^\/images\/cars\/[a-z0-9-]+\/[a-z0-9._-]+$/i.test(trimmed);
  }

  // Allow Cloudinary HTTPS uploads only
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    return parsed.hostname === 'res.cloudinary.com';
  } catch {
    return false;
  }
}

/**
 * Strictly scopes images to a single carId, sorts by sortOrder ascending,
 * and ensures index 0 is the sole primary image.
 */
export function normalizeCarImagesForCar<
  T extends Pick<CarImage, 'id' | 'carId' | 'sortOrder' | 'isPrimary'>,
>(carId: string, images: readonly T[] | null | undefined): T[] {
  if (!carId || !images || images.length === 0) {
    return [];
  }

  const scoped = images.filter((img) => img.carId === carId);
  if (scoped.length === 0) {
    return [];
  }

  const sorted = [...scoped].sort((a, b) => {
    const orderDiff = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
    if (orderDiff !== 0) return orderDiff;
    if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
    return a.id.localeCompare(b.id);
  });

  return sorted.map((img, idx) => ({
    ...img,
    sortOrder: idx,
    isPrimary: idx === 0,
  }));
}

export interface GalleryDisplayState<T> {
  images: T[];
  hasImages: boolean;
  showNavigation: boolean;
  showThumbnails: boolean;
}

/**
 * Computes deterministic gallery UI state for a car.
 * Never injects shared fallback photos from other vehicles.
 */
export function getCarGalleryState<
  T extends Pick<CarImage, 'id' | 'carId' | 'sortOrder' | 'isPrimary'>,
>(carId: string, images: readonly T[] | null | undefined): GalleryDisplayState<T> {
  const normalized = normalizeCarImagesForCar(carId, images);
  return {
    images: normalized,
    hasImages: normalized.length > 0,
    showNavigation: normalized.length > 1,
    showThumbnails: normalized.length > 1,
  };
}

export function hasMissingCarImages(
  images: readonly Pick<CarImage, 'carId'>[] | null | undefined,
  carId?: string
): boolean {
  if (!images) return true;
  const count = carId
    ? images.filter((img) => img.carId === carId).length
    : images.length;
  return count < MIN_RECOMMENDED_CAR_IMAGES;
}

export function getCarImageAlt(
  image: Pick<CarImage, 'altAr' | 'altEn' | 'angle'>,
  carTitle: string,
  lang: Locale
): string {
  const explicit =
    lang === 'ar'
      ? image.altAr?.trim() || image.altEn?.trim()
      : image.altEn?.trim() || image.altAr?.trim();

  if (explicit) return explicit;
  return `${carTitle} - ${getAngleLabel(image.angle, lang)}`;
}

export function sanitizeCarSlug(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || 'unassigned';
}

/**
 * Resolves the lightweight 800px card thumbnail for standard local car WebPs
 * (`01-front.webp`, `02-side.webp`, `03-interior.webp`, `04-rear.webp`, `05-detail.webp`).
 * Falls back to the original URL for Cloudinary or non-standard filenames.
 */
export function getCarImageThumbUrl(url: string): string {
  const match = url.match(
    /^(\/images\/cars\/[a-z0-9-]+\/(01-front|02-side|03-interior|04-rear|05-detail))\.webp$/i
  );
  if (match) {
    return `${match[1]}-thumb.webp`;
  }
  return url;
}

/**
 * Appends a stable cache-busting version query param to local `/images/cars/...` URLs
 * for non-illustrative photos so browsers and Next.js Image Optimizer never serve
 * previously cached illustrative renders at the same path.
 */
export function withCarImageCacheVersion(
  url: string,
  image?: Pick<CarImage, 'isIllustrative' | 'source'> | null
): string {
  if (!url.startsWith('/images/cars/') || url.includes('?')) {
    return url;
  }
  if (!image || image.isIllustrative) {
    return url;
  }
  const tag = (image.source ?? 'own').toLowerCase();
  return `${url}?v=${tag}`;
}

/**
 * Selects the best card thumbnail image for a vehicle in `/cars` listings:
 * - For real (non-illustrative, non-AI) photos, uses the primary front 3/4 view (`sortOrder: 0`),
 *   falling back to side profile if needed, mapped to its 800px card thumbnail.
 * - For illustrative image sets, prefers the full side profile (`02-side-thumb.webp`)
 *   so customers can immediately distinguish body styles (sedan, SUV, MPV, pickup, hatchback, roadster),
 *   while keeping `01-front.webp` as the primary hero image on the car details gallery.
 */
export function selectCarCardImage<
  T extends Pick<
    CarImage,
    'id' | 'carId' | 'url' | 'sortOrder' | 'isPrimary' | 'angle' | 'isIllustrative' | 'source' | 'blurDataUrl'
  >,
>(
  carId: string,
  images: readonly T[] | null | undefined
): (T & { thumbUrl: string; blurDataUrl: string; showIllustrativeBadge: boolean }) | null {
  const scoped = normalizeCarImagesForCar(carId, images);
  if (scoped.length === 0) return null;

  const primary = scoped[0];
  const hasRealPhotos = scoped.some((img) => !shouldShowIllustrativeBadge(img));
  if (hasRealPhotos) {
    const preferredReal =
      !shouldShowIllustrativeBadge(primary)
        ? primary
        : scoped.find((img) => !shouldShowIllustrativeBadge(img) && img.angle === 'FRONT') ??
          scoped.find((img) => !shouldShowIllustrativeBadge(img) && img.angle === 'SIDE') ??
          primary;

    return {
      ...preferredReal,
      thumbUrl: getCarImageThumbUrl(preferredReal.url),
      blurDataUrl: getCarImageBlurDataUrl(preferredReal),
      showIllustrativeBadge: shouldShowIllustrativeBadge(preferredReal),
    };
  }

  const sideIllustrative = scoped.find(
    (img) => shouldShowIllustrativeBadge(img) && img.angle === 'SIDE'
  );
  const chosen = sideIllustrative ?? primary;
  return {
    ...chosen,
    thumbUrl: getCarImageThumbUrl(chosen.url),
    blurDataUrl: getCarImageBlurDataUrl(chosen),
    showIllustrativeBadge: shouldShowIllustrativeBadge(chosen),
  };
}
