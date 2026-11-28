import sharp, { type Metadata } from 'sharp';
import type { CarImageAngle } from '@/core/domain';
import { MEDIA_CONFIG } from '@/config/media';
import { inspectCarPhotoForPrivacyAndWatermarks } from './car-photo-privacy';

export type UploadWarningCode =
  | 'LOW_QUALITY_DIMENSIONS'
  | 'THUMBNAIL_SOURCE_FILE'
  | 'POSSIBLE_LICENSE_PLATE'
  | 'POSSIBLE_WATERMARK_METADATA'
  | 'POSSIBLE_WATERMARK_OVERLAY';

export interface UploadImageWarning {
  code: UploadWarningCode;
  messageEn: string;
  messageAr: string;
}

export interface ValidatedWebpUpload {
  buffer: Buffer;
  thumbBuffer: Buffer;
  blurDataUrl: string;
  width: number;
  height: number;
  bytes: number;
  thumbWidth: number;
  thumbHeight: number;
  thumbBytes: number;
  originalWidth: number;
  originalHeight: number;
  originalBytes: number;
  detectedFormat: DetectedMagicFormat;
  exifStripped: boolean;
  focalX: number;
  focalY: number;
  warnings: UploadImageWarning[];
  format: 'webp';
}

export type ImageUploadErrorCode =
  | 'EMPTY_FILE'
  | 'FILE_TOO_LARGE'
  | 'UNSUPPORTED_TYPE'
  | 'INVALID_MAGIC_BYTES'
  | 'INVALID_IMAGE'
  | 'HEIC_UNSUPPORTED_RUNTIME'
  | 'DIMENSIONS_TOO_LARGE'
  | 'DIMENSIONS_TOO_SMALL';

export class ImageUploadValidationError extends Error {
  status: number;
  code: ImageUploadErrorCode;
  details?: Record<string, number | string>;

  constructor(
    message: string,
    status = 400,
    code: ImageUploadErrorCode = 'INVALID_IMAGE',
    details?: Record<string, number | string>
  ) {
    super(message);
    this.name = 'ImageUploadValidationError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export type DetectedMagicFormat = 'jpeg' | 'png' | 'webp' | 'heif';

const HEIF_BRANDS = new Set([
  'heic',
  'heix',
  'hevc',
  'hevx',
  'mif1',
  'msf1',
  'heim',
  'heis',
  'hevm',
  'hevs',
  'avif',
]);

const ALLOWED_SHARP_FORMATS = new Set(['jpeg', 'png', 'webp', 'heif']);

/**
 * Verifies the actual file type by inspecting raw magic bytes rather than
 * trusting file extensions or client-provided Content-Type headers.
 */
export function detectImageFormatByMagicBytes(
  buffer: Buffer
): DetectedMagicFormat | null {
  if (!buffer || buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }

  // HEIC / HEIF (ISO BMFF): ....ftyp<brand>
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const majorBrand = buffer.subarray(8, 12).toString('ascii').toLowerCase();
    if (HEIF_BRANDS.has(majorBrand)) {
      return 'heif';
    }
    // Check compatible brands (bytes 16..min(len, 64) in 4-byte steps)
    const maxOffset = Math.min(buffer.length, 64);
    for (let offset = 16; offset + 4 <= maxOffset; offset += 4) {
      const brand = buffer
        .subarray(offset, offset + 4)
        .toString('ascii')
        .toLowerCase();
      if (HEIF_BRANDS.has(brand)) {
        return 'heif';
      }
    }
  }

  return null;
}

/**
 * Detects whether a filename looks like a system-generated thumbnail (e.g. `01-front-thumb.webp`).
 */
export function isThumbnailFileName(fileName?: string | null): boolean {
  if (!fileName) return false;
  const stem = fileName.replace(/\.[^.]+$/, '');
  return /(?:^|[-_.])thumb(?:nail)?(?:[-_.]|$)/i.test(stem);
}

function clampUnit(value: number | undefined, fallback = 0.5): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(1, value));
}

export interface CropBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Computes a calm 3:2 crop rectangle centered around `(focalX, focalY)` in `[0, 1]`,
 * clamped to image boundaries with zero distortion and zero upscaling.
 */
export function computeFocalCropBox(
  imageWidth: number,
  imageHeight: number,
  targetAspect = MEDIA_CONFIG.TARGET_ASPECT_RATIO,
  focalX = 0.5,
  focalY = 0.5
): CropBox {
  const fx = clampUnit(focalX, 0.5);
  const fy = clampUnit(focalY, 0.5);

  const currentAspect = imageWidth / imageHeight;

  if (Math.abs(currentAspect - targetAspect) < 0.005) {
    return { left: 0, top: 0, width: imageWidth, height: imageHeight };
  }

  if (currentAspect > targetAspect) {
    // Wider than 3:2 -> crop horizontally around focalX
    const cropHeight = imageHeight;
    const cropWidth = Math.min(imageWidth, Math.round(imageHeight * targetAspect));
    const idealLeft = Math.round(fx * imageWidth - cropWidth / 2);
    const left = Math.max(0, Math.min(imageWidth - cropWidth, idealLeft));
    return { left, top: 0, width: cropWidth, height: cropHeight };
  }

  // Taller than 3:2 -> crop vertically around focalY
  const cropWidth = imageWidth;
  const cropHeight = Math.min(imageHeight, Math.round(imageWidth / targetAspect));
  const idealTop = Math.round(fy * imageHeight - cropHeight / 2);
  const top = Math.max(0, Math.min(imageHeight - cropHeight, idealTop));
  return { left: 0, top, width: cropWidth, height: cropHeight };
}

export interface ProcessUploadOptions {
  angle?: CarImageAngle;
  fileName?: string;
  focalX?: number;
  focalY?: number;
}

/**
 * Server-side validation & automatic WebP processing for uploaded car photos:
 * - Verifies true binary format via magic bytes (JPEG, PNG, WebP, HEIC/HEIF)
 * - Blocks oversized files (> 8 MB) and decompression bombs (> 12000×12000 px)
 * - Auto-rotates from EXIF and strips all EXIF/GPS metadata
 * - Applies a calm 3:2 crop using optional focal point (focalX, focalY)
 * - Downscales large photos to max 1600px wide (WebP quality 80) + 800px card thumbnail + blurDataUrl
 * - Never upscales smaller images:
 *   - Between 800×533 and <1200×800: accepted with a low-quality warning
 *   - Below 800px wide (or <533px tall): rejected with a clear error
 * - Flags *-thumb filenames with a gentle notice
 * - Runs non-blocking license-plate & watermark privacy inspection
 */
export async function validateAndConvertCarImageToWebp(
  inputBuffer: Buffer,
  mimeType: string,
  options: ProcessUploadOptions = {}
): Promise<ValidatedWebpUpload> {
  if (!inputBuffer || inputBuffer.length === 0) {
    throw new ImageUploadValidationError(
      'Uploaded image file is empty.',
      400,
      'EMPTY_FILE'
    );
  }

  if (inputBuffer.length > MEDIA_CONFIG.MAX_UPLOAD_SIZE_BYTES) {
    const maxMb = Math.round(MEDIA_CONFIG.MAX_UPLOAD_SIZE_BYTES / (1024 * 1024));
    throw new ImageUploadValidationError(
      `File exceeds maximum allowed size of ${maxMb} MB.`,
      400,
      'FILE_TOO_LARGE',
      { maxMb }
    );
  }

  // Verify real binary magic bytes first (never trust filename/MIME alone)
  const detectedFormat = detectImageFormatByMagicBytes(inputBuffer);
  if (!detectedFormat) {
    throw new ImageUploadValidationError(
      'Unsupported or fake image file. Allowed formats: JPEG, PNG, WebP, and HEIC/HEIF.',
      400,
      'INVALID_MAGIC_BYTES'
    );
  }

  // Also reject explicitly disallowed MIME types if the client sent a contradictory non-empty MIME
  const normalizedMime = (mimeType || '').toLowerCase().trim();
  const allowedMimes = MEDIA_CONFIG.ALLOWED_IMAGE_MIME_TYPES as readonly string[];
  if (
    normalizedMime &&
    normalizedMime !== 'application/octet-stream' &&
    !allowedMimes.includes(normalizedMime)
  ) {
    throw new ImageUploadValidationError(
      'Unsupported image type. Allowed formats: JPEG, PNG, WebP, and HEIC/HEIF.',
      400,
      'UNSUPPORTED_TYPE'
    );
  }

  let metadata: Metadata;
  try {
    metadata = await sharp(inputBuffer, {
      limitInputPixels: MEDIA_CONFIG.MAX_INPUT_PIXELS,
    }).metadata();
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : '';
    if (/pixel limit/i.test(errMsg)) {
      throw new ImageUploadValidationError(
        `Image dimensions exceed the maximum allowed ${MEDIA_CONFIG.MAX_PIXEL_DIMENSION}×${MEDIA_CONFIG.MAX_PIXEL_DIMENSION} pixels.`,
        400,
        'DIMENSIONS_TOO_LARGE',
        { maxDimension: MEDIA_CONFIG.MAX_PIXEL_DIMENSION }
      );
    }
    if (detectedFormat === 'heif') {
      throw new ImageUploadValidationError(
        'HEIC/HEIF decoding is not supported on this server build. Please convert to JPEG, PNG, or WebP.',
        400,
        'HEIC_UNSUPPORTED_RUNTIME'
      );
    }
    throw new ImageUploadValidationError(
      'Invalid or corrupted image file.',
      400,
      'INVALID_IMAGE'
    );
  }

  if (!metadata.format || !ALLOWED_SHARP_FORMATS.has(metadata.format)) {
    throw new ImageUploadValidationError(
      'Unsupported image binary format. Allowed formats: JPEG, PNG, WebP, and HEIC/HEIF.',
      400,
      'UNSUPPORTED_TYPE'
    );
  }

  const rawWidth = metadata.width ?? 0;
  const rawHeight = metadata.height ?? 0;

  if (
    rawWidth > MEDIA_CONFIG.MAX_PIXEL_DIMENSION ||
    rawHeight > MEDIA_CONFIG.MAX_PIXEL_DIMENSION
  ) {
    throw new ImageUploadValidationError(
      `Image dimensions (${rawWidth}×${rawHeight}) exceed the maximum allowed ${MEDIA_CONFIG.MAX_PIXEL_DIMENSION}×${MEDIA_CONFIG.MAX_PIXEL_DIMENSION} pixels.`,
      400,
      'DIMENSIONS_TOO_LARGE',
      {
        width: rawWidth,
        height: rawHeight,
        maxDimension: MEDIA_CONFIG.MAX_PIXEL_DIMENSION,
      }
    );
  }

  const orientation = metadata.orientation ?? 1;
  const isQuarterTurn = orientation >= 5 && orientation <= 8;
  const orientedWidth = isQuarterTurn ? rawHeight : rawWidth;
  const orientedHeight = isQuarterTurn ? rawWidth : rawHeight;

  if (
    orientedWidth < MEDIA_CONFIG.MIN_ACCEPTED_WIDTH ||
    orientedHeight < MEDIA_CONFIG.MIN_ACCEPTED_HEIGHT
  ) {
    throw new ImageUploadValidationError(
      `Image dimensions (${orientedWidth}×${orientedHeight}) are below the absolute minimum ${MEDIA_CONFIG.MIN_ACCEPTED_WIDTH}×${MEDIA_CONFIG.MIN_ACCEPTED_HEIGHT} pixels.`,
      400,
      'DIMENSIONS_TOO_SMALL',
      {
        width: orientedWidth,
        height: orientedHeight,
        minWidth: MEDIA_CONFIG.MIN_ACCEPTED_WIDTH,
        minHeight: MEDIA_CONFIG.MIN_ACCEPTED_HEIGHT,
      }
    );
  }

  const focalX = clampUnit(options.focalX, 0.5);
  const focalY = clampUnit(options.focalY, 0.5);

  const cropBox = computeFocalCropBox(
    orientedWidth,
    orientedHeight,
    MEDIA_CONFIG.TARGET_ASPECT_RATIO,
    focalX,
    focalY
  );

  if (
    cropBox.width < MEDIA_CONFIG.MIN_ACCEPTED_WIDTH ||
    cropBox.height < MEDIA_CONFIG.MIN_ACCEPTED_HEIGHT
  ) {
    throw new ImageUploadValidationError(
      `Image dimensions after 3:2 framing (${cropBox.width}×${cropBox.height}) are below the absolute minimum ${MEDIA_CONFIG.MIN_ACCEPTED_WIDTH}×${MEDIA_CONFIG.MIN_ACCEPTED_HEIGHT} pixels.`,
      400,
      'DIMENSIONS_TOO_SMALL',
      {
        width: cropBox.width,
        height: cropBox.height,
        minWidth: MEDIA_CONFIG.MIN_ACCEPTED_WIDTH,
        minHeight: MEDIA_CONFIG.MIN_ACCEPTED_HEIGHT,
      }
    );
  }

  const warnings: UploadImageWarning[] = [];

  if (isThumbnailFileName(options.fileName)) {
    warnings.push({
      code: 'THUMBNAIL_SOURCE_FILE',
      messageEn:
        'This file appears to be a system-generated thumbnail (*-thumb). Uploading the original full-size photo is recommended.',
      messageAr:
        'يبدو أن هذا الملف نسخة مصغّرة مولّدة من النظام (thumb). يُفضّل رفع الصورة الأصلية بدلاً من النسخة المصغّرة.',
    });
  }

  if (
    cropBox.width < MEDIA_CONFIG.RECOMMENDED_MIN_WIDTH ||
    cropBox.height < MEDIA_CONFIG.RECOMMENDED_MIN_HEIGHT
  ) {
    warnings.push({
      code: 'LOW_QUALITY_DIMENSIONS',
      messageEn: `Low quality (${cropBox.width}×${cropBox.height}px) — uploading a larger photo (${MEDIA_CONFIG.RECOMMENDED_MIN_WIDTH}×${MEDIA_CONFIG.RECOMMENDED_MIN_HEIGHT}px+) is recommended.`,
      messageAr: `جودة منخفضة (${cropBox.width}×${cropBox.height} بكسل)، يُفضّل رفع صورة أكبر (${MEDIA_CONFIG.RECOMMENDED_MIN_WIDTH}×${MEDIA_CONFIG.RECOMMENDED_MIN_HEIGHT} بكسل فأكثر).`,
    });
  }

  // Never upscale: keep cropped size if <= GALLERY_MAX_WIDTH, otherwise downscale to 1600px wide
  const galleryWidth = Math.min(cropBox.width, MEDIA_CONFIG.GALLERY_MAX_WIDTH);
  const galleryHeight =
    galleryWidth === cropBox.width
      ? cropBox.height
      : Math.round(galleryWidth / MEDIA_CONFIG.TARGET_ASPECT_RATIO);

  const thumbWidth = Math.min(cropBox.width, MEDIA_CONFIG.THUMB_WIDTH);
  const thumbHeight =
    thumbWidth === cropBox.width
      ? cropBox.height
      : Math.round(thumbWidth / MEDIA_CONFIG.TARGET_ASPECT_RATIO);

  const angle: CarImageAngle = options.angle ?? 'FRONT';

  try {
    // Normalize orientation into a raw/PNG intermediate buffer once (strips all EXIF/GPS),
    // then extract exact focal 3:2 crop and generate gallery + thumb + blur in parallel.
    const orientedPng = await sharp(inputBuffer, {
      limitInputPixels: MEDIA_CONFIG.MAX_INPUT_PIXELS,
    })
      .rotate()
      .extract(cropBox)
      .toBuffer();

    const galleryPipeline = sharp(orientedPng);
    if (galleryWidth < cropBox.width) {
      galleryPipeline.resize(galleryWidth, galleryHeight, {
        fit: 'fill',
        withoutEnlargement: true,
      });
    }

    const thumbPipeline = sharp(orientedPng);
    if (thumbWidth < cropBox.width) {
      thumbPipeline.resize(thumbWidth, thumbHeight, {
        fit: 'fill',
        withoutEnlargement: true,
      });
    }

    const [galleryResult, thumbResult, blurBuffer, privacy] = await Promise.all([
      galleryPipeline
        .webp({ quality: MEDIA_CONFIG.WEBP_QUALITY, effort: 4 })
        .toBuffer({ resolveWithObject: true }),
      thumbPipeline
        .webp({ quality: MEDIA_CONFIG.WEBP_QUALITY, effort: 4 })
        .toBuffer({ resolveWithObject: true }),
      sharp(orientedPng)
        .resize(16, 11, { fit: 'cover' })
        .webp({ quality: 35, effort: 4 })
        .toBuffer(),
      inspectCarPhotoForPrivacyAndWatermarks(inputBuffer, angle),
    ]);

    for (const pw of privacy.warnings) {
      if (pw.code === 'POSSIBLE_LICENSE_PLATE') {
        warnings.push({
          code: 'POSSIBLE_LICENSE_PLATE',
          messageEn:
            'Readable license plate detected — may need blurring before publishing.',
          messageAr:
            'تم رصد لوحة ترقيم مقروءة محتملة — قد تحتاج طمسًا قبل النشر.',
        });
      } else if (
        pw.code === 'POSSIBLE_WATERMARK_METADATA' ||
        pw.code === 'POSSIBLE_WATERMARK_OVERLAY'
      ) {
        warnings.push({
          code: pw.code,
          messageEn:
            'Possible watermark or logo detected — may need blurring or replacement before publishing.',
          messageAr:
            'تم رصد علامة مائية أو شعار محتمل — قد تحتاج طمسًا أو استبدالاً قبل النشر.',
        });
      }
    }

    const blurDataUrl = `data:image/webp;base64,${blurBuffer.toString('base64')}`;

    return {
      buffer: galleryResult.data,
      thumbBuffer: thumbResult.data,
      blurDataUrl,
      width: galleryResult.info.width,
      height: galleryResult.info.height,
      bytes: galleryResult.data.length,
      thumbWidth: thumbResult.info.width,
      thumbHeight: thumbResult.info.height,
      thumbBytes: thumbResult.data.length,
      originalWidth: orientedWidth,
      originalHeight: orientedHeight,
      originalBytes: inputBuffer.length,
      detectedFormat,
      exifStripped: true,
      focalX,
      focalY,
      warnings,
      format: 'webp',
    };
  } catch (err) {
    if (err instanceof ImageUploadValidationError) throw err;
    if (detectedFormat === 'heif') {
      throw new ImageUploadValidationError(
        'HEIC/HEIF decoding is not supported on this server build. Please convert to JPEG, PNG, or WebP.',
        400,
        'HEIC_UNSUPPORTED_RUNTIME'
      );
    }
    throw new ImageUploadValidationError(
      'Failed to process uploaded image file.',
      400,
      'INVALID_IMAGE'
    );
  }
}
