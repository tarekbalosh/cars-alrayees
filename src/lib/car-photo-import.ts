import fs from 'node:fs/promises';
import path from 'node:path';
import sharp, { type Metadata } from 'sharp';
import type { CarImageAngle, CarImageSource } from '@/core/domain';
import { CAR_IMAGE_ANGLE_LABELS, isAllowedCarImageUrl } from './car-images';
import {
  inspectCarPhotoForPrivacyAndWatermarks,
  type PhotoPrivacyWarning,
} from './car-photo-privacy';

export interface IncomingPhotoSlotSpec {
  stem: '01-front' | '02-side' | '03-interior' | '04-rear' | '05-detail';
  angle: CarImageAngle;
  sortOrder: number;
  required: boolean;
  isPrimary: boolean;
}

export const INCOMING_PHOTO_SLOTS: readonly IncomingPhotoSlotSpec[] = [
  { stem: '01-front', angle: 'FRONT', sortOrder: 0, required: true, isPrimary: true },
  { stem: '02-side', angle: 'SIDE', sortOrder: 1, required: true, isPrimary: false },
  { stem: '03-interior', angle: 'INTERIOR', sortOrder: 2, required: true, isPrimary: false },
  { stem: '04-rear', angle: 'REAR', sortOrder: 3, required: false, isPrimary: false },
  { stem: '05-detail', angle: 'DETAIL', sortOrder: 4, required: false, isPrimary: false },
] as const;

export const REQUIRED_INCOMING_STEMS = INCOMING_PHOTO_SLOTS.filter((s) => s.required).map(
  (s) => s.stem
);

export const ALLOWED_INCOMING_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const ALLOWED_SHARP_FORMATS = new Set(['jpeg', 'png', 'webp']);

const IGNORED_OS_FILES = new Set(['.DS_Store', 'Thumbs.db', '.gitkeep', 'desktop.ini']);

export const IMPORT_MIN_WIDTH = 1200;
export const IMPORT_MIN_HEIGHT = 800;
export const IMPORT_MIN_ASPECT_RATIO = 1.25; // 5:4 landscape minimum
export const IMPORT_MAX_ASPECT_RATIO = 2.05; // ~2:1 landscape maximum
export const IMPORT_TARGET_ASPECT_RATIO = 3 / 2; // 3:2 uniform car frame
export const IMPORT_GALLERY_MAX_WIDTH = 1600;
export const IMPORT_THUMB_WIDTH = 800;
export const IMPORT_WEBP_QUALITY = 81; // within 80–82

export class CarPhotoImportValidationError extends Error {
  code:
    | 'EMPTY_FILE'
    | 'INVALID_FORMAT'
    | 'DIMENSIONS_TOO_SMALL'
    | 'INVALID_ASPECT_RATIO';

  constructor(
    code: CarPhotoImportValidationError['code'],
    message: string
  ) {
    super(message);
    this.name = 'CarPhotoImportValidationError';
    this.code = code;
  }
}

export interface ProcessedCarPhoto {
  galleryBuffer: Buffer;
  thumbBuffer: Buffer;
  blurDataUrl: string;
  originalWidth: number;
  originalHeight: number;
  originalBytes: number;
  galleryWidth: number;
  galleryHeight: number;
  galleryBytes: number;
  thumbWidth: number;
  thumbHeight: number;
  thumbBytes: number;
  hadExifOrientation: boolean;
  warnings: PhotoPrivacyWarning[];
}

export interface ImportDbCarRecord {
  id: string;
  slug: string;
  brand: string;
  model: string;
  year: number;
  images?: { id: string; url: string; isIllustrative: boolean }[];
}

export interface ImportDbUpsertImageInput {
  carId: string;
  url: string;
  publicId: string | null;
  altEn: string;
  altAr: string;
  angle: CarImageAngle;
  sortOrder: number;
  isPrimary: boolean;
  isIllustrative: boolean;
  source: CarImageSource;
  license: string | null;
  blurDataUrl: string | null;
}

export interface PhotoImportDbClient {
  listCars: () => Promise<ImportDbCarRecord[]>;
  syncCarRealImages: (
    carId: string,
    images: readonly ImportDbUpsertImageInput[]
  ) => Promise<{ upsertedCount: number; removedIllustrativeCount: number }>;
}

export interface CloudinaryPhotoUploader {
  uploadCarPhoto: (params: {
    slug: string;
    stem: string;
    buffer: Buffer;
  }) => Promise<{ url: string; publicId: string }>;
}

export interface InvalidIncomingFile {
  slug: string | null;
  fileName: string;
  relativePath: string;
  reason: string;
}

export interface RejectedPhotoItem {
  slug: string;
  fileName: string;
  relativePath: string;
  stem: IncomingPhotoSlotSpec['stem'];
  reason: string;
  code: CarPhotoImportValidationError['code'] | 'READ_ERROR';
}

export interface PhotoWarningItem {
  slug: string;
  fileName: string;
  stem: IncomingPhotoSlotSpec['stem'];
  warning: PhotoPrivacyWarning;
}

export interface ProcessedPhotoSummary {
  stem: IncomingPhotoSlotSpec['stem'];
  angle: CarImageAngle;
  sourceFileName: string;
  outputGalleryPath: string;
  outputThumbPath: string;
  storedUrl: string;
  publicId: string | null;
  originalBytes: number;
  galleryBytes: number;
  thumbBytes: number;
  originalWidth: number;
  originalHeight: number;
  galleryWidth: number;
  galleryHeight: number;
  thumbWidth: number;
  thumbHeight: number;
  warnings: PhotoPrivacyWarning[];
}

export interface ReadyCarImportReport {
  carId: string;
  slug: string;
  carTitle: string;
  photos: ProcessedPhotoSummary[];
  totalOriginalBytes: number;
  totalGalleryBytes: number;
  totalThumbBytes: number;
  applied: boolean;
  upsertedRows: number;
  removedIllustrativeRows: number;
}

export interface IncompleteCarReport {
  slug: string;
  carTitle: string;
  foundStems: IncomingPhotoSlotSpec['stem'][];
  missingRequiredStems: IncomingPhotoSlotSpec['stem'][];
  rejectedCount: number;
  invalidFileCount: number;
}

export interface MissingCarReport {
  slug: string;
  carTitle: string;
  existingImageCount: number;
  existingIllustrativeCount: number;
}

export interface CarPhotoImportReport {
  mode: 'dry-run' | 'apply';
  incomingDir: string;
  publicCarsDir: string;
  source: CarImageSource;
  license: string | null;
  storageMode: 'local' | 'cloudinary';
  totalDbCars: number;
  readyCars: ReadyCarImportReport[];
  incompleteCars: IncompleteCarReport[];
  missingCars: MissingCarReport[];
  unknownSlugs: string[];
  invalidFiles: InvalidIncomingFile[];
  rejectedPhotos: RejectedPhotoItem[];
  warnings: PhotoWarningItem[];
  totals: {
    carsUpdated: number;
    photosImported: number;
    illustrativeRowsRemoved: number;
    totalOriginalBytes: number;
    totalGalleryBytes: number;
    totalThumbBytes: number;
  };
}

export interface RunCarPhotoImportOptions {
  incomingDir: string;
  publicCarsDir: string;
  db: PhotoImportDbClient;
  apply?: boolean;
  source?: CarImageSource;
  license?: string | null;
  storage?: 'local' | 'cloudinary' | 'auto';
  slugFilter?: string;
  cloudinaryUploader?: CloudinaryPhotoUploader | null;
}

const SLOT_BY_STEM = new Map<string, IncomingPhotoSlotSpec>(
  INCOMING_PHOTO_SLOTS.map((slot) => [slot.stem, slot])
);

export function matchIncomingFileName(
  fileName: string
): { slot: IncomingPhotoSlotSpec; extension: string } | null {
  const ext = path.extname(fileName).toLowerCase();
  if (!ALLOWED_INCOMING_EXTENSIONS.has(ext)) {
    return null;
  }
  const stem = path.basename(fileName, path.extname(fileName)).toLowerCase();
  const slot = SLOT_BY_STEM.get(stem);
  if (!slot) {
    return null;
  }
  return { slot, extension: ext };
}

/**
 * Validates and converts a single raw car photo buffer into:
 * - Gallery WebP (quality 81, max 1600px wide, calm 3:2 center crop, no distortion, no EXIF/GPS)
 * - Card thumbnail WebP (quality 81, 800×533, 3:2, no EXIF/GPS)
 * - Tiny LQIP blurDataUrl (16×11 WebP data URI)
 * Also runs automated license-plate & watermark inspection warnings.
 */
export async function processCarPhotoBuffer(
  inputBuffer: Buffer,
  angle: CarImageAngle
): Promise<ProcessedCarPhoto> {
  if (!inputBuffer || inputBuffer.length === 0) {
    throw new CarPhotoImportValidationError('EMPTY_FILE', 'Image file is empty.');
  }

  let metadata: Metadata;
  try {
    metadata = await sharp(inputBuffer).metadata();
  } catch {
    throw new CarPhotoImportValidationError(
      'INVALID_FORMAT',
      'File is corrupted or not a valid JPEG, PNG, or WebP image.'
    );
  }

  if (!metadata.format || !ALLOWED_SHARP_FORMATS.has(metadata.format)) {
    throw new CarPhotoImportValidationError(
      'INVALID_FORMAT',
      `Unsupported binary format "${metadata.format ?? 'unknown'}". Allowed formats: JPEG, PNG, WebP.`
    );
  }

  const rawWidth = metadata.width ?? 0;
  const rawHeight = metadata.height ?? 0;
  const orientation = metadata.orientation ?? 1;
  const isQuarterTurn = orientation >= 5 && orientation <= 8;
  const orientedWidth = isQuarterTurn ? rawHeight : rawWidth;
  const orientedHeight = isQuarterTurn ? rawWidth : rawHeight;

  if (orientedWidth < IMPORT_MIN_WIDTH || orientedHeight < IMPORT_MIN_HEIGHT) {
    throw new CarPhotoImportValidationError(
      'DIMENSIONS_TOO_SMALL',
      `Image dimensions after EXIF orientation (${orientedWidth}×${orientedHeight}) are smaller than the required minimum ${IMPORT_MIN_WIDTH}×${IMPORT_MIN_HEIGHT} px.`
    );
  }

  const aspectRatio = orientedWidth / orientedHeight;
  if (
    aspectRatio < IMPORT_MIN_ASPECT_RATIO ||
    aspectRatio > IMPORT_MAX_ASPECT_RATIO
  ) {
    throw new CarPhotoImportValidationError(
      'INVALID_ASPECT_RATIO',
      `Aspect ratio ${aspectRatio.toFixed(2)}:1 (${orientedWidth}×${orientedHeight}) is outside the acceptable landscape range (${IMPORT_MIN_ASPECT_RATIO.toFixed(2)}:1 – ${IMPORT_MAX_ASPECT_RATIO.toFixed(2)}:1) for a calm 3:2 car frame without distortion.`
    );
  }

  // Compute gentle 3:2 center-crop dimensions without upscaling smaller valid images
  let cropWidth: number;
  if (aspectRatio >= IMPORT_TARGET_ASPECT_RATIO) {
    cropWidth = Math.round(orientedHeight * IMPORT_TARGET_ASPECT_RATIO);
  } else {
    cropWidth = orientedWidth;
  }

  const galleryWidth = Math.min(cropWidth, IMPORT_GALLERY_MAX_WIDTH);
  const galleryHeight = Math.round(galleryWidth / IMPORT_TARGET_ASPECT_RATIO);
  const thumbWidth = IMPORT_THUMB_WIDTH;
  const thumbHeight = Math.round(thumbWidth / IMPORT_TARGET_ASPECT_RATIO);

  // `.rotate()` auto-orients pixels from EXIF Orientation and strips all EXIF/GPS metadata by default.
  const [galleryResult, thumbResult, blurBuffer, privacy] = await Promise.all([
    sharp(inputBuffer)
      .rotate()
      .resize(galleryWidth, galleryHeight, {
        fit: 'cover',
        position: 'centre',
      })
      .webp({ quality: IMPORT_WEBP_QUALITY, effort: 5 })
      .toBuffer({ resolveWithObject: true }),
    sharp(inputBuffer)
      .rotate()
      .resize(thumbWidth, thumbHeight, {
        fit: 'cover',
        position: 'centre',
      })
      .webp({ quality: IMPORT_WEBP_QUALITY, effort: 5 })
      .toBuffer({ resolveWithObject: true }),
    sharp(inputBuffer)
      .rotate()
      .resize(16, 11, {
        fit: 'cover',
        position: 'centre',
      })
      .webp({ quality: 35, effort: 4 })
      .toBuffer(),
    inspectCarPhotoForPrivacyAndWatermarks(inputBuffer, angle),
  ]);

  const blurDataUrl = `data:image/webp;base64,${blurBuffer.toString('base64')}`;

  return {
    galleryBuffer: galleryResult.data,
    thumbBuffer: thumbResult.data,
    blurDataUrl,
    originalWidth: orientedWidth,
    originalHeight: orientedHeight,
    originalBytes: inputBuffer.length,
    galleryWidth: galleryResult.info.width,
    galleryHeight: galleryResult.info.height,
    galleryBytes: galleryResult.data.length,
    thumbWidth: thumbResult.info.width,
    thumbHeight: thumbResult.info.height,
    thumbBytes: thumbResult.data.length,
    hadExifOrientation: orientation > 1,
    warnings: privacy.warnings,
  };
}

export function buildRealCarImageAlt(
  car: Pick<ImportDbCarRecord, 'brand' | 'model' | 'year'>,
  angle: CarImageAngle
): { altEn: string; altAr: string } {
  const title = `${car.brand} ${car.model} ${car.year}`;
  return {
    altEn: `${title} - ${CAR_IMAGE_ANGLE_LABELS[angle].en}`,
    altAr: `${title} - ${CAR_IMAGE_ANGLE_LABELS[angle].ar}`,
  };
}

async function pathExists(targetPath: string): Promise<boolean> {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Main car photo import pipeline.
 * - Defaults to `apply: false` (dry-run): inspects `incoming-car-photos/<slug>/`,
 *   validates every file, detects misnamed files/unknown slugs/missing cars,
 *   runs privacy/watermark checks, and reports before/after sizes WITHOUT modifying disk or DB.
 * - When `apply: true`: processes cars with all 3 required valid photos (`01-front`,
 *   `02-side`, `03-interior` + optional `04-rear`, `05-detail`), saves WebP gallery + thumb
 *   under `public/images/cars/<slug>/`, optionally uploads to Cloudinary, upserts `car_images`
 *   idempotently with `isIllustrative = false`, and removes illustrative rows for updated cars ONLY.
 */
export async function runCarPhotoImport(
  options: RunCarPhotoImportOptions
): Promise<CarPhotoImportReport> {
  const apply = options.apply ?? false;
  const source: CarImageSource = options.source ?? 'OWN';
  const license = options.license?.trim() || null;
  const requestedStorage = options.storage ?? 'local';
  const useCloudinary =
    requestedStorage === 'cloudinary' ||
    (requestedStorage === 'auto' && Boolean(options.cloudinaryUploader));
  const storageMode: 'local' | 'cloudinary' =
    useCloudinary && options.cloudinaryUploader ? 'cloudinary' : 'local';

  if (requestedStorage === 'cloudinary' && !options.cloudinaryUploader) {
    throw new Error(
      'Cloudinary storage was requested, but CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET are not configured.'
    );
  }

  const allDbCars = await options.db.listCars();
  const dbCars = options.slugFilter
    ? allDbCars.filter((c) => c.slug === options.slugFilter)
    : allDbCars;
  const carBySlug = new Map(dbCars.map((c) => [c.slug, c]));

  const readyCars: ReadyCarImportReport[] = [];
  const incompleteCars: IncompleteCarReport[] = [];
  const missingCars: MissingCarReport[] = [];
  const unknownSlugs: string[] = [];
  const invalidFiles: InvalidIncomingFile[] = [];
  const rejectedPhotos: RejectedPhotoItem[] = [];
  const warnings: PhotoWarningItem[] = [];

  const foundFolderSlugs = new Set<string>();

  if (await pathExists(options.incomingDir)) {
    const rootEntries = await fs.readdir(options.incomingDir, {
      withFileTypes: true,
    });
    const sortedEntries = [...rootEntries].sort((a, b) =>
      a.name.localeCompare(b.name)
    );

    for (const entry of sortedEntries) {
      if (IGNORED_OS_FILES.has(entry.name) || entry.name.toLowerCase() === 'readme.md') {
        continue;
      }

      if (!entry.isDirectory()) {
        invalidFiles.push({
          slug: null,
          fileName: entry.name,
          relativePath: entry.name,
          reason:
            'Files must be placed inside a car slug folder (incoming-car-photos/<slug>/01-front.jpg), not in the root folder.',
        });
        continue;
      }

      const slug = entry.name;
      if (options.slugFilter && slug !== options.slugFilter) {
        continue;
      }

      const car = carBySlug.get(slug);
      if (!car) {
        unknownSlugs.push(slug);
        continue;
      }

      foundFolderSlugs.add(slug);
      const carDir = path.join(options.incomingDir, slug);
      const carEntries = await fs.readdir(carDir, { withFileTypes: true });
      const sortedFiles = [...carEntries].sort((a, b) =>
        a.name.localeCompare(b.name)
      );

      const matchedByStem = new Map<
        IncomingPhotoSlotSpec['stem'],
        { slot: IncomingPhotoSlotSpec; fileName: string; fullPath: string }
      >();
      let carInvalidFileCount = 0;

      for (const fileEntry of sortedFiles) {
        if (IGNORED_OS_FILES.has(fileEntry.name)) {
          continue;
        }
        const relPath = path.join(slug, fileEntry.name);
        if (!fileEntry.isFile()) {
          carInvalidFileCount++;
          invalidFiles.push({
            slug,
            fileName: fileEntry.name,
            relativePath: relPath,
            reason: 'Nested directories are not expected inside a car photo folder.',
          });
          continue;
        }

        const matched = matchIncomingFileName(fileEntry.name);
        if (!matched) {
          carInvalidFileCount++;
          invalidFiles.push({
            slug,
            fileName: fileEntry.name,
            relativePath: relPath,
            reason:
              'Filename does not match expected pattern (01-front, 02-side, 03-interior, optional 04-rear, 05-detail with .jpg/.jpeg/.png/.webp).',
          });
          continue;
        }

        if (matchedByStem.has(matched.slot.stem)) {
          carInvalidFileCount++;
          invalidFiles.push({
            slug,
            fileName: fileEntry.name,
            relativePath: relPath,
            reason: `Duplicate photo slot "${matched.slot.stem}" found in folder "${slug}". Keep only one file per slot.`,
          });
          continue;
        }

        matchedByStem.set(matched.slot.stem, {
          slot: matched.slot,
          fileName: fileEntry.name,
          fullPath: path.join(carDir, fileEntry.name),
        });
      }

      // Process and validate each matched slot in canonical order
      const processedSlots: {
        slot: IncomingPhotoSlotSpec;
        fileName: string;
        processed: ProcessedCarPhoto;
      }[] = [];
      let carRejectedCount = 0;

      for (const slot of INCOMING_PHOTO_SLOTS) {
        const candidate = matchedByStem.get(slot.stem);
        if (!candidate) continue;

        try {
          const rawBuf = await fs.readFile(candidate.fullPath);
          const processed = await processCarPhotoBuffer(rawBuf, slot.angle);
          processedSlots.push({
            slot,
            fileName: candidate.fileName,
            processed,
          });
          for (const warning of processed.warnings) {
            warnings.push({
              slug,
              fileName: candidate.fileName,
              stem: slot.stem,
              warning,
            });
          }
        } catch (error) {
          carRejectedCount++;
          const isValidationErr =
            error instanceof CarPhotoImportValidationError;
          rejectedPhotos.push({
            slug,
            fileName: candidate.fileName,
            relativePath: path.join(slug, candidate.fileName),
            stem: slot.stem,
            code: isValidationErr ? error.code : 'READ_ERROR',
            reason:
              error instanceof Error
                ? error.message
                : 'Failed to process image file.',
          });
        }
      }

      const validStems = new Set(processedSlots.map((p) => p.slot.stem));
      const missingRequiredStems = REQUIRED_INCOMING_STEMS.filter(
        (stem) => !validStems.has(stem)
      );

      const carTitle = `${car.brand} ${car.model} ${car.year}`;

      if (missingRequiredStems.length > 0 || carRejectedCount > 0) {
        incompleteCars.push({
          slug,
          carTitle,
          foundStems: processedSlots.map((p) => p.slot.stem),
          missingRequiredStems,
          rejectedCount: carRejectedCount,
          invalidFileCount: carInvalidFileCount,
        });
        continue;
      }

      // Car is ready: all 3 required photos are valid (plus any valid optional 04-rear / 05-detail)
      const targetDir = path.join(options.publicCarsDir, slug);
      const photoSummaries: ProcessedPhotoSummary[] = [];
      const dbImages: ImportDbUpsertImageInput[] = [];

      if (apply) {
        await fs.mkdir(targetDir, { recursive: true });
      }

      for (let idx = 0; idx < processedSlots.length; idx++) {
        const { slot, fileName, processed } = processedSlots[idx];
        const galleryFileName = `${slot.stem}.webp`;
        const thumbFileName = `${slot.stem}-thumb.webp`;
        const galleryFsPath = path.join(targetDir, galleryFileName);
        const thumbFsPath = path.join(targetDir, thumbFileName);
        const localUrl = `/images/cars/${slug}/${galleryFileName}`;

        let storedUrl = localUrl;
        let publicId: string | null = null;

        if (apply) {
          await fs.writeFile(galleryFsPath, processed.galleryBuffer);
          await fs.writeFile(thumbFsPath, processed.thumbBuffer);

          if (storageMode === 'cloudinary' && options.cloudinaryUploader) {
            const uploaded = await options.cloudinaryUploader.uploadCarPhoto({
              slug,
              stem: slot.stem,
              buffer: processed.galleryBuffer,
            });
            storedUrl = uploaded.url;
            publicId = uploaded.publicId;
          }
        }

        if (!isAllowedCarImageUrl(storedUrl, slug)) {
          throw new Error(
            `Resolved image URL "${storedUrl}" failed per-car URL allowlist for slug "${slug}".`
          );
        }

        const alts = buildRealCarImageAlt(car, slot.angle);
        dbImages.push({
          carId: car.id,
          url: storedUrl,
          publicId,
          altEn: alts.altEn,
          altAr: alts.altAr,
          angle: slot.angle,
          sortOrder: idx,
          isPrimary: idx === 0,
          isIllustrative: false,
          source,
          license,
          blurDataUrl: processed.blurDataUrl,
        });

        photoSummaries.push({
          stem: slot.stem,
          angle: slot.angle,
          sourceFileName: fileName,
          outputGalleryPath: galleryFsPath,
          outputThumbPath: thumbFsPath,
          storedUrl,
          publicId,
          originalBytes: processed.originalBytes,
          galleryBytes: processed.galleryBytes,
          thumbBytes: processed.thumbBytes,
          originalWidth: processed.originalWidth,
          originalHeight: processed.originalHeight,
          galleryWidth: processed.galleryWidth,
          galleryHeight: processed.galleryHeight,
          thumbWidth: processed.thumbWidth,
          thumbHeight: processed.thumbHeight,
          warnings: processed.warnings,
        });
      }

      let upsertedRows = 0;
      let removedIllustrativeRows = 0;

      if (apply) {
        const dbResult = await options.db.syncCarRealImages(car.id, dbImages);
        upsertedRows = dbResult.upsertedCount;
        removedIllustrativeRows = dbResult.removedIllustrativeCount;
      }

      readyCars.push({
        carId: car.id,
        slug,
        carTitle,
        photos: photoSummaries,
        totalOriginalBytes: photoSummaries.reduce((acc, p) => acc + p.originalBytes, 0),
        totalGalleryBytes: photoSummaries.reduce((acc, p) => acc + p.galleryBytes, 0),
        totalThumbBytes: photoSummaries.reduce((acc, p) => acc + p.thumbBytes, 0),
        applied: apply,
        upsertedRows,
        removedIllustrativeRows,
      });
    }
  }

  for (const car of dbCars) {
    if (!foundFolderSlugs.has(car.slug)) {
      const imgs = car.images ?? [];
      missingCars.push({
        slug: car.slug,
        carTitle: `${car.brand} ${car.model} ${car.year}`,
        existingImageCount: imgs.length,
        existingIllustrativeCount: imgs.filter((i) => i.isIllustrative).length,
      });
    }
  }

  const totalOriginalBytes = readyCars.reduce((acc, c) => acc + c.totalOriginalBytes, 0);
  const totalGalleryBytes = readyCars.reduce((acc, c) => acc + c.totalGalleryBytes, 0);
  const totalThumbBytes = readyCars.reduce((acc, c) => acc + c.totalThumbBytes, 0);

  return {
    mode: apply ? 'apply' : 'dry-run',
    incomingDir: options.incomingDir,
    publicCarsDir: options.publicCarsDir,
    source,
    license,
    storageMode,
    totalDbCars: dbCars.length,
    readyCars,
    incompleteCars,
    missingCars,
    unknownSlugs,
    invalidFiles,
    rejectedPhotos,
    warnings,
    totals: {
      carsUpdated: apply ? readyCars.length : 0,
      photosImported: apply
        ? readyCars.reduce((acc, c) => acc + c.photos.length, 0)
        : 0,
      illustrativeRowsRemoved: apply
        ? readyCars.reduce((acc, c) => acc + c.removedIllustrativeRows, 0)
        : 0,
      totalOriginalBytes,
      totalGalleryBytes,
      totalThumbBytes,
    },
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatImportReport(report: CarPhotoImportReport): string {
  const lines: string[] = [];
  const header =
    report.mode === 'apply'
      ? '=== CAR PHOTOS IMPORT — APPLIED ==='
      : '=== CAR PHOTOS IMPORT — DRY RUN (NO CHANGES MADE) ===';

  lines.push(header);
  lines.push(`Incoming folder : ${report.incomingDir}`);
  lines.push(`Output folder   : ${report.publicCarsDir}`);
  lines.push(`Storage target  : ${report.storageMode}`);
  lines.push(
    `Source / License: ${report.source}${report.license ? ` (${report.license})` : ''}`
  );
  lines.push(`Cars in database: ${report.totalDbCars}`);
  lines.push('');

  lines.push(`✅ Ready cars (${report.readyCars.length}):`);
  if (report.readyCars.length === 0) {
    lines.push('   (none)');
  } else {
    for (const car of report.readyCars) {
      const savedPct =
        car.totalOriginalBytes > 0
          ? Math.round(
              (1 - car.totalGalleryBytes / car.totalOriginalBytes) * 100
            )
          : 0;
      lines.push(
        `   - ${car.slug} (${car.carTitle}): ${car.photos.length} photos | raw ${formatBytes(
          car.totalOriginalBytes
        )} -> gallery ${formatBytes(car.totalGalleryBytes)} (${savedPct}% smaller) + thumbs ${formatBytes(
          car.totalThumbBytes
        )}`
      );
      for (const p of car.photos) {
        lines.push(
          `       • ${p.sourceFileName} -> ${p.stem}.webp (${p.galleryWidth}×${p.galleryHeight}, ${formatBytes(
            p.originalBytes
          )} -> ${formatBytes(p.galleryBytes)}) + ${p.stem}-thumb.webp (${p.thumbWidth}×${p.thumbHeight}, ${formatBytes(
            p.thumbBytes
          )})`
        );
      }
      if (car.applied) {
        lines.push(
          `       ↳ DB synced: ${car.upsertedRows} real row(s) upserted, ${car.removedIllustrativeRows} illustrative row(s) removed.`
        );
      }
    }
  }
  lines.push('');

  if (report.incompleteCars.length > 0) {
    lines.push(`⚠️ Incomplete cars (${report.incompleteCars.length}) — skipped:`);
    for (const c of report.incompleteCars) {
      lines.push(
        `   - ${c.slug} (${c.carTitle}): valid=[${c.foundStems.join(', ') || 'none'}], missing required=[${
          c.missingRequiredStems.join(', ') || 'none'
        }], rejected=${c.rejectedCount}, invalidFiles=${c.invalidFileCount}`
      );
    }
    lines.push('');
  }

  if (report.rejectedPhotos.length > 0) {
    lines.push(`❌ Rejected photos (${report.rejectedPhotos.length}):`);
    for (const r of report.rejectedPhotos) {
      lines.push(`   - ${r.relativePath}: [${r.code}] ${r.reason}`);
    }
    lines.push('');
  }

  if (report.invalidFiles.length > 0) {
    lines.push(`❌ Non-matching / unexpected files (${report.invalidFiles.length}):`);
    for (const f of report.invalidFiles) {
      lines.push(`   - ${f.relativePath}: ${f.reason}`);
    }
    lines.push('');
  }

  if (report.unknownSlugs.length > 0) {
    lines.push(`❌ Unknown car slug folders (${report.unknownSlugs.length}):`);
    for (const slug of report.unknownSlugs) {
      lines.push(`   - ${slug} (no matching Car.slug in database)`);
    }
    lines.push('');
  }

  if (report.warnings.length > 0) {
    lines.push(`🛡️ Privacy & Watermark Warnings (${report.warnings.length}):`);
    for (const w of report.warnings) {
      lines.push(`   - [${w.warning.code}] ${w.slug}/${w.fileName}: ${w.warning.messageEn}`);
    }
    lines.push('');
  }

  lines.push(
    `📭 Cars without incoming photos (${report.missingCars.length}) — left untouched:`
  );
  if (report.missingCars.length === 0) {
    lines.push('   (none — all cars matched!)');
  } else {
    const preview = report.missingCars.slice(0, 12);
    for (const m of preview) {
      lines.push(`   - ${m.slug} (${m.carTitle})`);
    }
    if (report.missingCars.length > preview.length) {
      lines.push(
        `   ... and ${report.missingCars.length - preview.length} more car(s).`
      );
    }
  }

  if (report.mode === 'dry-run') {
    lines.push('');
    lines.push(
      'ℹ️ Dry run complete. No files or database rows were modified.'
    );
    lines.push(
      '   To apply on your Neon staging branch first, run:'
    );
    lines.push(
      '   STAGING_DATABASE_URL="<neon-staging-url>" npm run photos:import -- --apply --source=own'
    );
  }

  return lines.join('\n');
}
