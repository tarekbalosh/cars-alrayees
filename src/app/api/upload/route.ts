import { NextRequest, NextResponse } from 'next/server';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import cloudinary from '@/lib/cloudinary';
import { getAdminSession } from '@/lib/auth';
import { MEDIA_CONFIG } from '@/config/media';
import {
  createRateLimiter,
  getRequestClientKey,
  verifyAdminCsrf,
} from '@/lib/admin-security';
import {
  ImageUploadValidationError,
  validateAndConvertCarImageToWebp,
} from '@/lib/car-image-upload';
import { isValidCarImageAngle, sanitizeCarSlug } from '@/lib/car-images';
import type { CarImageAngle } from '@/core/domain';

const uploadRateLimiter = createRateLimiter({
  maxRequests: MEDIA_CONFIG.UPLOAD_RATE_LIMIT_MAX,
  windowMs: MEDIA_CONFIG.UPLOAD_RATE_LIMIT_WINDOW_MS,
});

function hasCloudinaryCredentials(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

function parseOptionalUnitFloat(raw: FormDataEntryValue | null): number | undefined {
  if (typeof raw !== 'string' || !raw.trim()) return undefined;
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export async function POST(req: NextRequest) {
  try {
    // 1. Admin authentication
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized', errorCode: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }

    // 2. CSRF / same-origin validation
    const csrf = verifyAdminCsrf(req);
    if (!csrf.valid) {
      return NextResponse.json(
        { error: 'Invalid request origin', errorCode: 'CSRF_REJECTED' },
        { status: 403 }
      );
    }

    // 3. Rate limiting
    const rateKey = getRequestClientKey(req, session.user?.name || 'admin');
    const rate = uploadRateLimiter.check(rateKey);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: 'Too many upload requests. Please try again shortly.',
          errorCode: 'RATE_LIMITED',
          retryAfterSeconds: rate.retryAfterSeconds,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(rate.retryAfterSeconds) },
        }
      );
    }

    const formData = await req.formData();
    const file = formData.get('file');
    const rawSlug = formData.get('carSlug');
    const rawAngle = formData.get('angle');
    const focalX = parseOptionalUnitFloat(formData.get('focalX'));
    const focalY = parseOptionalUnitFloat(formData.get('focalY'));

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'No file provided', errorCode: 'EMPTY_FILE' },
        { status: 400 }
      );
    }

    const safeSlug = sanitizeCarSlug(
      typeof rawSlug === 'string' ? rawSlug : 'unassigned'
    );
    const angle: CarImageAngle = isValidCarImageAngle(rawAngle)
      ? rawAngle
      : 'FRONT';
    const angleSegment = angle.toLowerCase();

    const inputBuffer = Buffer.from(await file.arrayBuffer());
    const processed = await validateAndConvertCarImageToWebp(
      inputBuffer,
      file.type,
      {
        angle,
        fileName: file.name,
        focalX,
        focalY,
      }
    );

    const timestamp = Date.now();
    const stem = `${timestamp}-${angleSegment}`;

    if (hasCloudinaryCredentials()) {
      const folder = `cars/${safeSlug}`;
      const uploadBuffer = (buf: Buffer, publicId: string) =>
        new Promise<{
          secure_url: string;
          public_id: string;
          width?: number;
          height?: number;
          bytes?: number;
        }>((resolve, reject) => {
          const uploadStream = cloudinary.uploader.upload_stream(
            {
              folder,
              format: 'webp',
              resource_type: 'image',
              public_id: publicId,
              overwrite: false,
            },
            (error, uploadResult) => {
              if (error || !uploadResult) {
                reject(error ?? new Error('Cloudinary upload failed'));
              } else {
                resolve(uploadResult);
              }
            }
          );
          uploadStream.end(buf);
        });

      const [galleryCloud, thumbCloud] = await Promise.all([
        uploadBuffer(processed.buffer, stem),
        uploadBuffer(processed.thumbBuffer, `${stem}-thumb`),
      ]);

      return NextResponse.json({
        url: galleryCloud.secure_url,
        secure_url: galleryCloud.secure_url,
        thumbUrl: thumbCloud.secure_url,
        publicId: galleryCloud.public_id,
        public_id: galleryCloud.public_id,
        blurDataUrl: processed.blurDataUrl,
        width: galleryCloud.width ?? processed.width,
        height: galleryCloud.height ?? processed.height,
        bytes: galleryCloud.bytes ?? processed.bytes,
        thumbWidth: processed.thumbWidth,
        thumbHeight: processed.thumbHeight,
        thumbBytes: processed.thumbBytes,
        originalWidth: processed.originalWidth,
        originalHeight: processed.originalHeight,
        originalBytes: processed.originalBytes,
        warnings: processed.warnings,
        format: 'webp',
      });
    }

    // Local project storage fallback (scoped strictly to public/images/cars/<slug>/)
    const galleryFileName = `${stem}.webp`;
    const thumbFileName = `${stem}-thumb.webp`;
    const targetDir = path.join(
      process.cwd(),
      'public',
      'images',
      'cars',
      safeSlug
    );
    await mkdir(targetDir, { recursive: true });
    await Promise.all([
      writeFile(path.join(targetDir, galleryFileName), processed.buffer),
      writeFile(path.join(targetDir, thumbFileName), processed.thumbBuffer),
    ]);

    const localUrl = `/images/cars/${safeSlug}/${galleryFileName}`;
    const localThumbUrl = `/images/cars/${safeSlug}/${thumbFileName}`;

    return NextResponse.json({
      url: localUrl,
      secure_url: localUrl,
      thumbUrl: localThumbUrl,
      publicId: null,
      public_id: null,
      blurDataUrl: processed.blurDataUrl,
      width: processed.width,
      height: processed.height,
      bytes: processed.bytes,
      thumbWidth: processed.thumbWidth,
      thumbHeight: processed.thumbHeight,
      thumbBytes: processed.thumbBytes,
      originalWidth: processed.originalWidth,
      originalHeight: processed.originalHeight,
      originalBytes: processed.originalBytes,
      warnings: processed.warnings,
      format: 'webp',
    });
  } catch (error: unknown) {
    if (error instanceof ImageUploadValidationError) {
      return NextResponse.json(
        {
          error: error.message,
          errorCode: error.code,
          details: error.details,
        },
        { status: error.status }
      );
    }
    console.error('Upload Error:', error instanceof Error ? error.message : 'Unknown');
    return NextResponse.json(
      { error: 'Upload failed', errorCode: 'UPLOAD_FAILED' },
      { status: 500 }
    );
  }
}
