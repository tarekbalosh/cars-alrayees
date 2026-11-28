/**
 * Centralized configuration for admin car photo uploads, image processing,
 * quality thresholds, security limits, and translation rate limits.
 */
export const MEDIA_CONFIG = {
  /** Maximum uploaded file size in bytes (8 MB). */
  MAX_UPLOAD_SIZE_BYTES: 8 * 1024 * 1024,

  /** Maximum allowed pixel dimension on either edge to block decompression bombs. */
  MAX_PIXEL_DIMENSION: 12_000,

  /** Maximum total input pixels passed to Sharp (12000 × 12000 = 144 MP). */
  MAX_INPUT_PIXELS: 12_000 * 12_000,

  /** Absolute minimum accepted dimensions (below this is rejected). */
  MIN_ACCEPTED_WIDTH: 800,
  MIN_ACCEPTED_HEIGHT: 533,

  /** Recommended minimum dimensions (between MIN_ACCEPTED and RECOMMENDED is accepted with a warning). */
  RECOMMENDED_MIN_WIDTH: 1200,
  RECOMMENDED_MIN_HEIGHT: 800,

  /** Target calm aspect ratio for gallery & card images (3:2). */
  TARGET_ASPECT_RATIO: 3 / 2,

  /** Maximum output gallery width in pixels (height follows 3:2 = 1067px). */
  GALLERY_MAX_WIDTH: 1600,

  /** Card thumbnail width in pixels (height follows 3:2 = 533px). */
  THUMB_WIDTH: 800,

  /** WebP output quality (0–100). */
  WEBP_QUALITY: 80,

  /** Supported upload MIME types (actual binary header is also verified via magic bytes). */
  ALLOWED_IMAGE_MIME_TYPES: [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/heif',
  ] as const,

  /** Per-car gallery counts. */
  MIN_RECOMMENDED_CAR_IMAGES: 3,
  MAX_CAR_IMAGES: 8,

  /** Admin upload rate limit: max uploads per window per admin/IP. */
  UPLOAD_RATE_LIMIT_MAX: 40,
  UPLOAD_RATE_LIMIT_WINDOW_MS: 10 * 60 * 1000, // 10 minutes
} as const;

export const TRANSLATION_CONFIG = {
  /** Default provider when TRANSLATE_PROVIDER is not explicitly set. */
  DEFAULT_PROVIDER: 'free' as const,

  /** Supported provider identifiers for TRANSLATE_PROVIDER env var. */
  SUPPORTED_PROVIDERS: ['free', 'claude', 'google', 'deepl'] as const,

  /** Debounce delay in milliseconds for auto-translation in admin forms. */
  DEBOUNCE_MS: 700,

  /** Upstream request timeout in milliseconds. */
  REQUEST_TIMEOUT_MS: 12_000,

  /** Max input character lengths per field type. */
  MAX_LENGTH_BY_FIELD: {
    name: 160,
    alt: 240,
    feature: 160,
    description: 1500,
  } as const,

  /** Server-side translation cache TTL & max entries. */
  CACHE_TTL_MS: 30 * 60 * 1000, // 30 minutes
  CACHE_MAX_ENTRIES: 500,

  /** Per-admin hourly rate limit. */
  RATE_LIMIT_MAX_PER_HOUR: 120,
  RATE_LIMIT_WINDOW_MS: 60 * 60 * 1000, // 1 hour
} as const;
