import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import type { CarImage } from '../src/core/domain';
import {
  DEFAULT_CAR_BLUR_DATA_URL,
  getCarImageBlurDataUrl,
  getCarImageThumbUrl,
  parseCarImageSource,
  selectCarCardImage,
  shouldShowIllustrativeBadge,
} from '../src/lib/car-images';
import {
  CarPhotoImportValidationError,
  formatImportReport,
  matchIncomingFileName,
  processCarPhotoBuffer,
  runCarPhotoImport,
  type ImportDbCarRecord,
  type ImportDbUpsertImageInput,
  type PhotoImportDbClient,
} from '../src/lib/car-photo-import';
import { inspectCarPhotoForPrivacyAndWatermarks } from '../src/lib/car-photo-privacy';

async function createSyntheticCarPhoto(options: {
  width: number;
  height: number;
  format?: 'jpeg' | 'png' | 'webp';
  orientation?: number;
  exifDescription?: string;
  drawLicensePlate?: boolean;
  blurLicensePlate?: boolean;
  drawCornerWatermark?: boolean;
}): Promise<Buffer> {
  const { width, height, format = 'jpeg' } = options;

  // Smooth studio-like SVG background (no sharp corners or text noise unless requested)
  const plateSvg = options.drawLicensePlate
    ? options.blurLicensePlate
      ? `
        <defs>
          <filter id="plateBlur" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="14"/>
          </filter>
        </defs>
        <g filter="url(#plateBlur)">
          <rect x="${Math.round(width * 0.37)}" y="${Math.round(height * 0.67)}" width="${Math.round(width * 0.26)}" height="${Math.round(height * 0.08)}" rx="6" fill="#0b0f17"/>
          <text x="${Math.round(width * 0.5)}" y="${Math.round(height * 0.728)}" text-anchor="middle" font-family="monospace" font-weight="900" font-size="${Math.round(height * 0.055)}" fill="#ffffff" letter-spacing="8">WXY 4829</text>
        </g>
      `
      : `
        <rect x="${Math.round(width * 0.37)}" y="${Math.round(height * 0.67)}" width="${Math.round(width * 0.26)}" height="${Math.round(height * 0.08)}" rx="4" fill="#05070c" stroke="#e2e8f0" stroke-width="3"/>
        <text x="${Math.round(width * 0.5)}" y="${Math.round(height * 0.728)}" text-anchor="middle" font-family="monospace" font-weight="900" font-size="${Math.round(height * 0.055)}" fill="#ffffff" letter-spacing="8">WXY 4829</text>
      `
    : '';

  const watermarkSvg = options.drawCornerWatermark
    ? `
      <g>
        <rect x="${Math.round(width * 0.79)}" y="${Math.round(height * 0.895)}" width="${Math.round(width * 0.19)}" height="${Math.round(height * 0.08)}" fill="#0f172a" fill-opacity="0.88"/>
        <text x="${Math.round(width * 0.885)}" y="${Math.round(height * 0.95)}" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="${Math.round(height * 0.042)}" fill="#ffffff" letter-spacing="3">STOCK SAMPLE</text>
      </g>
    `
    : '';

  const svg = Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#dbe4ef"/>
          <stop offset="65%" stop-color="#c9d6e5"/>
          <stop offset="100%" stop-color="#94a3b8"/>
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#bg)"/>
      <ellipse cx="${Math.round(width * 0.5)}" cy="${Math.round(height * 0.6)}" rx="${Math.round(width * 0.34)}" ry="${Math.round(height * 0.18)}" fill="#1d4ed8"/>
      ${plateSvg}
      ${watermarkSvg}
    </svg>
  `);

  let pipeline = sharp(svg);

  if (options.orientation || options.exifDescription) {
    pipeline = pipeline.withExif({
      IFD0: {
        ...(options.exifDescription
          ? { ImageDescription: options.exifDescription }
          : {}),
        Make: 'TestCamera',
      },
      IFD3: {
        GPSLatitudeRef: 'N',
        GPSLongitudeRef: 'E',
      },
    });
    if (options.orientation) {
      pipeline = pipeline.withMetadata({ orientation: options.orientation });
    }
  }

  if (format === 'png') {
    return pipeline.png().toBuffer();
  }
  if (format === 'webp') {
    return pipeline.webp({ quality: 92 }).toBuffer();
  }
  return pipeline.jpeg({ quality: 94 }).toBuffer();
}

function createInMemoryImportDb(initialCars: ImportDbCarRecord[]) {
  const imagesByCarId = new Map<string, ImportDbUpsertImageInput[]>();

  for (const car of initialCars) {
    const seeded: ImportDbUpsertImageInput[] = (car.images ?? []).map(
      (img, idx) => ({
        carId: car.id,
        url: img.url,
        publicId: null,
        altEn: `Illustration of ${car.brand} ${car.model} ${car.year}`,
        altAr: `رسم توضيحي ${car.brand} ${car.model} ${car.year}`,
        angle: idx === 0 ? 'FRONT' : idx === 1 ? 'SIDE' : 'REAR',
        sortOrder: idx,
        isPrimary: idx === 0,
        isIllustrative: img.isIllustrative,
        source: 'OWN',
        license: null,
        blurDataUrl: null,
      })
    );
    imagesByCarId.set(car.id, seeded);
  }

  const db: PhotoImportDbClient = {
    async listCars() {
      return initialCars.map((car) => ({
        ...car,
        images: (imagesByCarId.get(car.id) ?? []).map((img, i) => ({
          id: `${car.id}-img-${i}`,
          url: img.url,
          isIllustrative: img.isIllustrative,
        })),
      }));
    },
    async syncCarRealImages(carId, images) {
      const existing = [...(imagesByCarId.get(carId) ?? [])];
      const byUrl = new Map(existing.map((img) => [img.url, img]));

      for (const img of images) {
        byUrl.set(img.url, { ...img });
      }

      const importedUrls = new Set(images.map((i) => i.url));
      let removedIllustrativeCount = 0;
      for (const [url, row] of byUrl.entries()) {
        if (row.isIllustrative && !importedUrls.has(url)) {
          byUrl.delete(url);
          removedIllustrativeCount++;
        }
      }

      const nextRows = [...byUrl.values()].sort(
        (a, b) => a.sortOrder - b.sortOrder
      );
      imagesByCarId.set(carId, nextRows);

      return {
        upsertedCount: images.length,
        removedIllustrativeCount,
      };
    },
  };

  return { db, imagesByCarId };
}

describe('Real car photo processing (validation, EXIF stripping, 3:2 crop, WebP)', () => {
  it('rejects undersized photos (< 1200x800) with a clear error message', async () => {
    const tiny = await createSyntheticCarPhoto({ width: 900, height: 600, format: 'jpeg' });

    await assert.rejects(
      () => processCarPhotoBuffer(tiny, 'FRONT'),
      (err: unknown) =>
        err instanceof CarPhotoImportValidationError &&
        err.code === 'DIMENSIONS_TOO_SMALL' &&
        /1200×800/.test(err.message)
    );
  });

  it('rejects photos with unsuitable aspect ratio (portrait or ultra-wide)', async () => {
    const portrait = await createSyntheticCarPhoto({
      width: 1200,
      height: 1800,
      format: 'jpeg',
    });
    const ultraWide = await createSyntheticCarPhoto({
      width: 2800,
      height: 900,
      format: 'jpeg',
    });

    await assert.rejects(
      () => processCarPhotoBuffer(portrait, 'FRONT'),
      (err: unknown) =>
        err instanceof CarPhotoImportValidationError &&
        err.code === 'INVALID_ASPECT_RATIO'
    );

    await assert.rejects(
      () => processCarPhotoBuffer(ultraWide, 'SIDE'),
      (err: unknown) =>
        err instanceof CarPhotoImportValidationError &&
        err.code === 'INVALID_ASPECT_RATIO'
    );
  });

  it('auto-rotates EXIF orientation, strips EXIF/GPS, crops calmly to 3:2 WebP (<=1600px + 800px thumb + blurDataUrl)', async () => {
    // Stored as 1200x1800 with EXIF Orientation=6 (90deg CW) -> oriented 1800x1200 (3:2 landscape)
    const rotatedWithExif = await createSyntheticCarPhoto({
      width: 1200,
      height: 1800,
      format: 'jpeg',
      orientation: 6,
    });

    const inputMeta = await sharp(rotatedWithExif).metadata();
    assert.equal(inputMeta.orientation, 6);
    assert.ok(inputMeta.exif, 'Input fixture must contain EXIF before stripping');

    const processed = await processCarPhotoBuffer(rotatedWithExif, 'FRONT');

    assert.equal(processed.hadExifOrientation, true);
    assert.equal(processed.originalWidth, 1800);
    assert.equal(processed.originalHeight, 1200);
    assert.equal(processed.galleryWidth, 1600);
    assert.equal(processed.galleryHeight, 1067);
    assert.equal(processed.thumbWidth, 800);
    assert.equal(processed.thumbHeight, 533);
    assert.ok(processed.blurDataUrl.startsWith('data:image/webp;base64,'));

    const outGalleryMeta = await sharp(processed.galleryBuffer).metadata();
    assert.equal(outGalleryMeta.format, 'webp');
    assert.equal(outGalleryMeta.width, 1600);
    assert.equal(outGalleryMeta.height, 1067);
    assert.equal(outGalleryMeta.exif, undefined, 'Gallery WebP must have EXIF/GPS stripped');
    assert.equal(outGalleryMeta.orientation, undefined);

    const outThumbMeta = await sharp(processed.thumbBuffer).metadata();
    assert.equal(outThumbMeta.format, 'webp');
    assert.equal(outThumbMeta.width, 800);
    assert.equal(outThumbMeta.height, 533);
    assert.equal(outThumbMeta.exif, undefined, 'Thumb WebP must have EXIF/GPS stripped');
  });
});

describe('Privacy & watermark automated inspection warnings', () => {
  it('warns on unblurred license plates and stays quiet when the plate is blurred', async () => {
    const clearPlate = await createSyntheticCarPhoto({
      width: 1600,
      height: 1067,
      format: 'png',
      drawLicensePlate: true,
      blurLicensePlate: false,
    });
    const blurredPlate = await createSyntheticCarPhoto({
      width: 1600,
      height: 1067,
      format: 'png',
      drawLicensePlate: true,
      blurLicensePlate: true,
    });

    const clearResult = await inspectCarPhotoForPrivacyAndWatermarks(clearPlate, 'FRONT');
    assert.equal(
      clearResult.hasLicensePlateWarning,
      true,
      'Unblurred plate should trigger POSSIBLE_LICENSE_PLATE warning'
    );

    const blurredResult = await inspectCarPhotoForPrivacyAndWatermarks(blurredPlate, 'FRONT');
    assert.equal(
      blurredResult.hasLicensePlateWarning,
      false,
      'Blurred plate should not trigger license plate warning'
    );
  });

  it('warns on visible corner watermarks and stock watermark metadata', async () => {
    const cornerWatermark = await createSyntheticCarPhoto({
      width: 1600,
      height: 1067,
      format: 'png',
      drawCornerWatermark: true,
    });
    const metadataWatermark = await createSyntheticCarPhoto({
      width: 1600,
      height: 1067,
      format: 'jpeg',
      exifDescription: 'Preview from Shutterstock stock collection',
    });
    const cleanPhoto = await createSyntheticCarPhoto({
      width: 1600,
      height: 1067,
      format: 'png',
    });

    const cornerRes = await inspectCarPhotoForPrivacyAndWatermarks(cornerWatermark, 'SIDE');
    assert.equal(cornerRes.hasWatermarkWarning, true);
    assert.ok(cornerRes.warnings.some((w) => w.code === 'POSSIBLE_WATERMARK_OVERLAY'));

    const metaRes = await inspectCarPhotoForPrivacyAndWatermarks(metadataWatermark, 'INTERIOR');
    assert.equal(metaRes.hasWatermarkWarning, true);
    assert.ok(metaRes.warnings.some((w) => w.code === 'POSSIBLE_WATERMARK_METADATA'));

    const cleanRes = await inspectCarPhotoForPrivacyAndWatermarks(cleanPhoto, 'FRONT');
    assert.equal(cleanRes.warnings.length, 0);
  });
});

describe('Car photo import pipeline (dry-run, misnamed files, idempotency, isolation)', () => {
  it('matches only canonical filenames and rejects misnamed files', () => {
    assert.equal(matchIncomingFileName('01-front.jpg')?.slot.angle, 'FRONT');
    assert.equal(matchIncomingFileName('02-side.PNG')?.slot.angle, 'SIDE');
    assert.equal(matchIncomingFileName('03-interior.webp')?.slot.angle, 'INTERIOR');
    assert.equal(matchIncomingFileName('04-rear.jpeg')?.slot.angle, 'REAR');
    assert.equal(matchIncomingFileName('05-detail.jpg')?.slot.angle, 'DETAIL');

    assert.equal(matchIncomingFileName('front.jpg'), null);
    assert.equal(matchIncomingFileName('IMG_1234.jpg'), null);
    assert.equal(matchIncomingFileName('03-rear.jpg'), null);
    assert.equal(matchIncomingFileName('01-front.gif'), null);
  });

  it('reports misnamed files, unknown slugs, missing cars in dry-run without modifying disk or DB, then imports idempotently on apply', async () => {
    const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'alrayees-photo-import-'));
    const incomingDir = path.join(tmpRoot, 'incoming-car-photos');
    const publicCarsDir = path.join(tmpRoot, 'public', 'images', 'cars');

    try {
      await fs.mkdir(path.join(incomingDir, 'honda-crv-2024'), { recursive: true });
      await fs.mkdir(path.join(incomingDir, 'mazda-3-2024'), { recursive: true });
      await fs.mkdir(path.join(incomingDir, 'unknown-slug-2099'), { recursive: true });

      const validImg = await createSyntheticCarPhoto({
        width: 1920,
        height: 1080,
        format: 'png',
      });
      const tinyImg = await createSyntheticCarPhoto({
        width: 800,
        height: 600,
        format: 'jpeg',
      });

      // Ready car: honda-crv-2024 (3 required valid photos + 1 stray misnamed file)
      await fs.writeFile(path.join(incomingDir, 'honda-crv-2024', '01-front.png'), validImg);
      await fs.writeFile(path.join(incomingDir, 'honda-crv-2024', '02-side.png'), validImg);
      await fs.writeFile(path.join(incomingDir, 'honda-crv-2024', '03-interior.png'), validImg);
      await fs.writeFile(path.join(incomingDir, 'honda-crv-2024', 'wrong-name.jpg'), validImg);

      // Incomplete/rejected car: mazda-3-2024 (missing 03-interior + undersized 01-front)
      await fs.writeFile(path.join(incomingDir, 'mazda-3-2024', '01-front.jpg'), tinyImg);
      await fs.writeFile(path.join(incomingDir, 'mazda-3-2024', '02-side.png'), validImg);

      // Stray root file
      await fs.writeFile(path.join(incomingDir, 'stray-photo.jpg'), validImg);

      const { db, imagesByCarId } = createInMemoryImportDb([
        {
          id: 'car-crv',
          slug: 'honda-crv-2024',
          brand: 'Honda',
          model: 'CR-V',
          year: 2024,
          images: [
            { id: 'old-1', url: '/images/cars/honda-crv-2024/01-front.webp', isIllustrative: true },
            { id: 'old-2', url: '/images/cars/honda-crv-2024/02-side.webp', isIllustrative: true },
            { id: 'old-3', url: '/images/cars/honda-crv-2024/03-rear.webp', isIllustrative: true },
          ],
        },
        {
          id: 'car-mazda3',
          slug: 'mazda-3-2024',
          brand: 'Mazda',
          model: '3',
          year: 2024,
          images: [
            { id: 'm-1', url: '/images/cars/mazda-3-2024/01-front.webp', isIllustrative: true },
            { id: 'm-2', url: '/images/cars/mazda-3-2024/02-side.webp', isIllustrative: true },
            { id: 'm-3', url: '/images/cars/mazda-3-2024/03-rear.webp', isIllustrative: true },
          ],
        },
        {
          id: 'car-vios',
          slug: 'toyota-vios-2024',
          brand: 'Toyota',
          model: 'Vios',
          year: 2024,
          images: [
            { id: 'v-1', url: '/images/cars/toyota-vios-2024/01-front.webp', isIllustrative: true },
            { id: 'v-2', url: '/images/cars/toyota-vios-2024/02-side.webp', isIllustrative: true },
            { id: 'v-3', url: '/images/cars/toyota-vios-2024/03-rear.webp', isIllustrative: true },
          ],
        },
      ]);

      // 1) Dry-run report: must modify NOTHING
      const dryRun = await runCarPhotoImport({
        incomingDir,
        publicCarsDir,
        db,
        apply: false,
        source: 'OWN',
        license: 'Al Rayees Fleet Shoot 2026',
        storage: 'local',
      });

      assert.equal(dryRun.mode, 'dry-run');
      assert.equal(dryRun.readyCars.length, 1);
      assert.equal(dryRun.readyCars[0].slug, 'honda-crv-2024');
      assert.equal(dryRun.incompleteCars.length, 1);
      assert.equal(dryRun.incompleteCars[0].slug, 'mazda-3-2024');
      assert.equal(dryRun.missingCars.length, 1);
      assert.equal(dryRun.missingCars[0].slug, 'toyota-vios-2024');
      assert.deepEqual(dryRun.unknownSlugs, ['unknown-slug-2099']);
      assert.equal(dryRun.invalidFiles.length, 2);
      assert.ok(dryRun.invalidFiles.some((f) => f.fileName === 'wrong-name.jpg'));
      assert.ok(dryRun.invalidFiles.some((f) => f.fileName === 'stray-photo.jpg'));
      assert.equal(dryRun.rejectedPhotos.length, 1);
      assert.equal(dryRun.rejectedPhotos[0].code, 'DIMENSIONS_TOO_SMALL');
      assert.equal(dryRun.totals.carsUpdated, 0);

      // Verify disk and DB completely untouched after dry-run
      await assert.rejects(() => fs.access(path.join(publicCarsDir, 'honda-crv-2024')));
      assert.ok(imagesByCarId.get('car-crv')?.every((img) => img.isIllustrative === true));

      const printed = formatImportReport(dryRun);
      assert.match(printed, /DRY RUN/i);
      assert.match(printed, /wrong-name\.jpg/);
      assert.match(printed, /toyota-vios-2024/);

      // 2) Apply run #1
      const run1 = await runCarPhotoImport({
        incomingDir,
        publicCarsDir,
        db,
        apply: true,
        source: 'OWN',
        license: 'Al Rayees Fleet Shoot 2026',
        storage: 'local',
      });

      assert.equal(run1.mode, 'apply');
      assert.equal(run1.totals.carsUpdated, 1);
      assert.equal(run1.totals.photosImported, 3);
      assert.equal(run1.totals.illustrativeRowsRemoved, 1); // old 03-rear.webp removed

      const crvRows = imagesByCarId.get('car-crv') ?? [];
      assert.equal(crvRows.length, 3);
      assert.deepEqual(
        crvRows.map((r) => r.url),
        [
          '/images/cars/honda-crv-2024/01-front.webp',
          '/images/cars/honda-crv-2024/02-side.webp',
          '/images/cars/honda-crv-2024/03-interior.webp',
        ]
      );
      assert.ok(crvRows.every((r) => r.isIllustrative === false));
      assert.ok(crvRows.every((r) => r.source === 'OWN'));
      assert.ok(crvRows.every((r) => r.license === 'Al Rayees Fleet Shoot 2026'));
      assert.ok(crvRows.every((r) => r.blurDataUrl?.startsWith('data:image/webp;base64,')));

      // Files written on disk for gallery + thumb
      for (const stem of ['01-front', '02-side', '03-interior']) {
        const gStat = await fs.stat(path.join(publicCarsDir, 'honda-crv-2024', `${stem}.webp`));
        const tStat = await fs.stat(path.join(publicCarsDir, 'honda-crv-2024', `${stem}-thumb.webp`));
        assert.ok(gStat.size > 0);
        assert.ok(tStat.size > 0);
      }

      // Car without incoming photos (toyota-vios-2024) & incomplete car (mazda-3-2024) remain untouched
      const viosRows = imagesByCarId.get('car-vios') ?? [];
      assert.equal(viosRows.length, 3);
      assert.ok(viosRows.every((r) => r.isIllustrative === true));
      assert.ok(viosRows.every((r) => r.url.startsWith('/images/cars/toyota-vios-2024/')));

      const mazdaRows = imagesByCarId.get('car-mazda3') ?? [];
      assert.equal(mazdaRows.length, 3);
      assert.ok(mazdaRows.every((r) => r.isIllustrative === true));

      // 3) Re-running apply must be 100% idempotent with ZERO duplicate rows
      const run2 = await runCarPhotoImport({
        incomingDir,
        publicCarsDir,
        db,
        apply: true,
        source: 'OWN',
        license: 'Al Rayees Fleet Shoot 2026',
        storage: 'local',
      });

      assert.equal(run2.totals.carsUpdated, 1);
      assert.equal(run2.totals.illustrativeRowsRemoved, 0);
      assert.equal((imagesByCarId.get('car-crv') ?? []).length, 3);
      assert.equal((imagesByCarId.get('car-vios') ?? []).length, 3);
    } finally {
      await fs.rm(tmpRoot, { recursive: true, force: true });
    }
  });
});

describe('Illustrative badge visibility, source parsing, and card blur/thumb helpers', () => {
  function makeCarImage(overrides: Partial<CarImage>): CarImage {
    return {
      id: 'img-1',
      carId: 'car-1',
      url: '/images/cars/honda-crv-2024/01-front.webp',
      publicId: null,
      altAr: null,
      altEn: null,
      angle: 'FRONT',
      isPrimary: true,
      isIllustrative: false,
      source: 'OWN',
      license: null,
      blurDataUrl: null,
      sortOrder: 0,
      createdAt: new Date('2026-01-01T00:00:00Z'),
      ...overrides,
    };
  }

  it('hides illustrative badge for real OWN/LICENSED photos and always shows it for illustrative or AI_GENERATED photos', () => {
    assert.equal(
      shouldShowIllustrativeBadge(makeCarImage({ isIllustrative: false, source: 'OWN' })),
      false
    );
    assert.equal(
      shouldShowIllustrativeBadge(makeCarImage({ isIllustrative: false, source: 'LICENSED' })),
      false
    );
    assert.equal(
      shouldShowIllustrativeBadge(makeCarImage({ isIllustrative: true, source: 'OWN' })),
      true
    );
    assert.equal(
      shouldShowIllustrativeBadge(makeCarImage({ isIllustrative: false, source: 'AI_GENERATED' })),
      true
    );
  });

  it('parses CLI image source strings and resolves thumbs & blur placeholders for all canonical slots', () => {
    assert.equal(parseCarImageSource('own'), 'OWN');
    assert.equal(parseCarImageSource('licensed'), 'LICENSED');
    assert.equal(parseCarImageSource('ai-generated'), 'AI_GENERATED');
    assert.equal(parseCarImageSource('AI_GENERATED'), 'AI_GENERATED');
    assert.equal(parseCarImageSource('unknown'), null);

    assert.equal(
      getCarImageThumbUrl('/images/cars/honda-crv-2024/03-interior.webp'),
      '/images/cars/honda-crv-2024/03-interior-thumb.webp'
    );
    assert.equal(
      getCarImageThumbUrl('/images/cars/honda-crv-2024/04-rear.webp'),
      '/images/cars/honda-crv-2024/04-rear-thumb.webp'
    );
    assert.equal(
      getCarImageThumbUrl('/images/cars/honda-crv-2024/05-detail.webp'),
      '/images/cars/honda-crv-2024/05-detail-thumb.webp'
    );

    assert.equal(getCarImageBlurDataUrl(null), DEFAULT_CAR_BLUR_DATA_URL);
    assert.equal(
      getCarImageBlurDataUrl({ blurDataUrl: 'data:image/webp;base64,AAA' }),
      'data:image/webp;base64,AAA'
    );

    // Card selection respects AI_GENERATED badge override even if isIllustrative=false
    const aiCard = selectCarCardImage('car-ai', [
      makeCarImage({
        id: 'ai-front',
        carId: 'car-ai',
        url: '/images/cars/honda-crv-2024/01-front.webp',
        angle: 'FRONT',
        isIllustrative: false,
        source: 'AI_GENERATED',
      }),
    ]);
    assert.equal(aiCard?.showIllustrativeBadge, true);
    assert.equal(aiCard?.thumbUrl, '/images/cars/honda-crv-2024/01-front-thumb.webp');
    assert.equal(aiCard?.blurDataUrl, DEFAULT_CAR_BLUR_DATA_URL);

    // Real photo card hides badge and uses stored blurDataUrl
    const realCard = selectCarCardImage('car-real', [
      makeCarImage({
        id: 'real-front',
        carId: 'car-real',
        url: '/images/cars/honda-crv-2024/01-front.webp',
        angle: 'FRONT',
        isIllustrative: false,
        source: 'OWN',
        blurDataUrl: 'data:image/webp;base64,REALBLUR',
      }),
    ]);
    assert.equal(realCard?.showIllustrativeBadge, false);
    assert.equal(realCard?.thumbUrl, '/images/cars/honda-crv-2024/01-front-thumb.webp');
    assert.equal(realCard?.blurDataUrl, 'data:image/webp;base64,REALBLUR');
  });
});
