import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import type { CarImage } from '../src/core/domain';
import {
  getCarGalleryState,
  getCarImageAlt,
  getCarImageThumbUrl,
  hasMissingCarImages,
  isAllowedCarImageUrl,
  normalizeCarImagesForCar,
  selectCarCardImage,
} from '../src/lib/car-images';
import {
  ImageUploadValidationError,
  validateAndConvertCarImageToWebp,
} from '../src/lib/car-image-upload';
import {
  removeDemoCars,
  upsertSeedCatalog,
  type SeedPrismaClient,
} from '../prisma/seed';
import {
  SEED_ALL_CARS,
  SEED_BASE_CARS,
  SEED_CATEGORIES,
  SEED_DEMO_CARS,
} from '../prisma/data/cars';

function makeImage(
  overrides: Partial<CarImage> & { id: string; carId: string; url: string }
): CarImage {
  return {
    publicId: null,
    altAr: null,
    altEn: null,
    angle: 'FRONT',
    isPrimary: false,
    isIllustrative: false,
    sortOrder: 0,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}

function createInMemorySeedDb() {
  const categoriesStore = new Map<string, { id: string; slug: string }>();
  const carsStore = new Map<string, { id: string; slug: string; isDemo: boolean }>();
  const pricingStore = new Map<string, { carId: string }>();
  const imagesStore = new Map<
    string,
    {
      id: string;
      carId: string;
      url: string;
      sortOrder: number;
      isPrimary: boolean;
      isIllustrative: boolean;
      angle: string;
    }
  >();

  const mockDb = {
    category: {
      upsert: async ({ where }: { where: { slug: string } }) => {
        const existing = categoriesStore.get(where.slug);
        if (existing) return existing;
        const created = { id: `cat-${where.slug}`, slug: where.slug };
        categoriesStore.set(where.slug, created);
        return created;
      },
    },
    car: {
      upsert: async ({
        where,
        create,
        update,
      }: {
        where: { slug: string };
        create: { isDemo?: boolean };
        update: { isDemo?: boolean };
      }) => {
        const existing = carsStore.get(where.slug);
        if (existing) {
          existing.isDemo = update.isDemo ?? existing.isDemo;
          return existing;
        }
        const created = {
          id: `car-${where.slug}`,
          slug: where.slug,
          isDemo: create.isDemo ?? false,
        };
        carsStore.set(where.slug, created);
        return created;
      },
      deleteMany: async ({ where }: { where: { isDemo: boolean } }) => {
        let count = 0;
        for (const [slug, car] of carsStore.entries()) {
          if (car.isDemo === where.isDemo) {
            carsStore.delete(slug);
            for (const [imgKey, img] of imagesStore.entries()) {
              if (img.carId === car.id) imagesStore.delete(imgKey);
            }
            count++;
          }
        }
        return { count };
      },
    },
    carPricing: {
      upsert: async ({ where }: { where: { carId: string } }) => {
        pricingStore.set(where.carId, { carId: where.carId });
        return { carId: where.carId };
      },
    },
    carImage: {
      count: async ({
        where,
      }: {
        where: { carId: string; isIllustrative?: boolean };
      }) => {
        let total = 0;
        for (const row of imagesStore.values()) {
          if (
            row.carId === where.carId &&
            (where.isIllustrative === undefined ||
              row.isIllustrative === where.isIllustrative)
          ) {
            total++;
          }
        }
        return total;
      },
      deleteMany: async ({
        where,
      }: {
        where: { carId: string; url: { startsWith: string } };
      }) => {
        let count = 0;
        for (const [key, row] of imagesStore.entries()) {
          if (
            row.carId === where.carId &&
            row.url.startsWith(where.url.startsWith)
          ) {
            imagesStore.delete(key);
            count++;
          }
        }
        return { count };
      },
      upsert: async ({
        where,
        create,
        update,
      }: {
        where: { carId_url: { carId: string; url: string } };
        create: {
          carId: string;
          url: string;
          sortOrder: number;
          isPrimary: boolean;
          isIllustrative?: boolean;
          angle: string;
        };
        update: {
          sortOrder: number;
          isPrimary: boolean;
          isIllustrative?: boolean;
          angle: string;
        };
      }) => {
        const key = `${where.carId_url.carId}::${where.carId_url.url}`;
        const existing = imagesStore.get(key);
        if (existing) {
          const merged = {
            ...existing,
            ...update,
            isIllustrative: update.isIllustrative ?? existing.isIllustrative,
          };
          imagesStore.set(key, merged);
          return merged;
        }
        const created = {
          id: `img-${imagesStore.size + 1}`,
          ...create,
          isIllustrative: create.isIllustrative ?? false,
        };
        imagesStore.set(key, created);
        return created;
      },
    },
  } as unknown as SeedPrismaClient;

  return { mockDb, categoriesStore, carsStore, pricingStore, imagesStore };
}

describe('Car gallery strict car_id scoping, ordering, thumbnails, and empty-slot prevention', () => {
  it('never returns an image belonging to a different carId', () => {
    const mixedImages: CarImage[] = [
      makeImage({
        id: 'img-other-1',
        carId: 'car-audi',
        url: '/images/cars/audi-a4-2024/01-front.webp',
        sortOrder: 0,
        isPrimary: true,
      }),
      makeImage({
        id: 'img-crv-2',
        carId: 'car-honda-crv',
        url: '/images/cars/honda-crv-2024/02-side.webp',
        angle: 'SIDE',
        sortOrder: 1,
      }),
      makeImage({
        id: 'img-crv-1',
        carId: 'car-honda-crv',
        url: '/images/cars/honda-crv-2024/01-front.webp',
        angle: 'FRONT',
        sortOrder: 0,
        isIllustrative: true,
      }),
      makeImage({
        id: 'img-other-2',
        carId: 'car-mazda',
        url: '/images/cars/mazda-mx5-2024/03-rear.webp',
        sortOrder: 2,
      }),
    ];

    const state = getCarGalleryState('car-honda-crv', mixedImages);

    assert.equal(state.images.length, 2);
    assert.ok(state.images.every((img) => img.carId === 'car-honda-crv'));
    assert.deepEqual(
      state.images.map((i) => i.id),
      ['img-crv-1', 'img-crv-2']
    );
    assert.equal(state.images[0].isPrimary, true);
    assert.equal(state.images[0].isIllustrative, true);
    assert.equal(state.images[1].isPrimary, false);
  });

  it('orders images strictly by sortOrder ascending and sets index 0 as primary', () => {
    const unordered: CarImage[] = [
      makeImage({
        id: 'img-3',
        carId: 'car-1',
        url: '/images/cars/honda-crv-2024/03-rear.webp',
        angle: 'REAR',
        sortOrder: 5,
        isPrimary: true,
      }),
      makeImage({
        id: 'img-1',
        carId: 'car-1',
        url: '/images/cars/honda-crv-2024/01-front.webp',
        angle: 'FRONT',
        sortOrder: 0,
        isPrimary: false,
      }),
      makeImage({
        id: 'img-2',
        carId: 'car-1',
        url: '/images/cars/honda-crv-2024/02-side.webp',
        angle: 'SIDE',
        sortOrder: 2,
        isPrimary: false,
      }),
    ];

    const sorted = normalizeCarImagesForCar('car-1', unordered);
    assert.deepEqual(
      sorted.map((i) => i.id),
      ['img-1', 'img-2', 'img-3']
    );
    assert.deepEqual(
      sorted.map((i) => i.sortOrder),
      [0, 1, 2]
    );
    assert.deepEqual(
      sorted.map((i) => i.isPrimary),
      [true, false, false]
    );
  });

  it('shows only 1 image with no empty slots, no arrows, and no thumbnails when a car has 1 photo', () => {
    const single = [
      makeImage({
        id: 'only-1',
        carId: 'car-single',
        url: '/images/cars/honda-city-2024/01-front.webp',
        angle: 'FRONT',
        altEn: 'Illustration of Honda City 2024 - Front View',
        altAr: 'رسم توضيحي لسيارة Honda City 2024 - منظر أمامي',
        sortOrder: 0,
        isIllustrative: true,
      }),
    ];

    const state = getCarGalleryState('car-single', single);
    assert.equal(state.hasImages, true);
    assert.equal(state.images.length, 1);
    assert.equal(state.showNavigation, false);
    assert.equal(state.showThumbnails, false);
    assert.equal(hasMissingCarImages(state.images, 'car-single'), true);
    assert.equal(
      getCarImageAlt(state.images[0], 'Honda City 2024', 'ar'),
      'رسم توضيحي لسيارة Honda City 2024 - منظر أمامي'
    );
  });

  it('returns zero images (no shared fallback photo) when a car has no images', () => {
    const state = getCarGalleryState('car-empty', []);
    assert.equal(state.hasImages, false);
    assert.equal(state.images.length, 0);
    assert.equal(state.showNavigation, false);
    assert.equal(state.showThumbnails, false);
  });

  it('maps local 01-front.webp and 02-side.webp to 800px thumbs and selects side thumb for illustrative cards only', () => {
    assert.equal(
      getCarImageThumbUrl('/images/cars/honda-crv-2024/01-front.webp'),
      '/images/cars/honda-crv-2024/01-front-thumb.webp'
    );
    assert.equal(
      getCarImageThumbUrl('/images/cars/honda-crv-2024/02-side.webp'),
      '/images/cars/honda-crv-2024/02-side-thumb.webp'
    );
    assert.equal(
      getCarImageThumbUrl('https://res.cloudinary.com/demo/image/upload/v1/cars/honda-crv-2024/01-front.webp'),
      'https://res.cloudinary.com/demo/image/upload/v1/cars/honda-crv-2024/01-front.webp'
    );

    const illustrativeSet: CarImage[] = [
      makeImage({
        id: 'front-1',
        carId: 'car-crv',
        url: '/images/cars/honda-crv-2024/01-front.webp',
        angle: 'FRONT',
        sortOrder: 0,
        isPrimary: true,
        isIllustrative: true,
      }),
      makeImage({
        id: 'side-1',
        carId: 'car-crv',
        url: '/images/cars/honda-crv-2024/02-side.webp',
        angle: 'SIDE',
        sortOrder: 1,
        isPrimary: false,
        isIllustrative: true,
      }),
    ];

    // Card prefers 02-side-thumb.webp for illustrative demo cars
    const cardChosen = selectCarCardImage('car-crv', illustrativeSet);
    assert.equal(cardChosen?.angle, 'SIDE');
    assert.equal(cardChosen?.thumbUrl, '/images/cars/honda-crv-2024/02-side-thumb.webp');

    // Gallery keeps 01-front.webp as the primary hero image
    const galleryState = getCarGalleryState('car-crv', illustrativeSet);
    assert.equal(galleryState.images[0].angle, 'FRONT');
    assert.equal(galleryState.images[0].url, '/images/cars/honda-crv-2024/01-front.webp');

    // Real uploaded photos always keep primary (index 0) on the card
    const realSet: CarImage[] = [
      makeImage({
        id: 'real-front',
        carId: 'car-real',
        url: 'https://res.cloudinary.com/demo/image/upload/cars/honda-crv-2024/front.webp',
        angle: 'FRONT',
        sortOrder: 0,
        isPrimary: true,
        isIllustrative: false,
      }),
      makeImage({
        id: 'real-side',
        carId: 'car-real',
        url: 'https://res.cloudinary.com/demo/image/upload/cars/honda-crv-2024/side.webp',
        angle: 'SIDE',
        sortOrder: 1,
        isPrimary: false,
        isIllustrative: false,
      }),
    ];
    const realCard = selectCarCardImage('car-real', realSet);
    assert.equal(realCard?.id, 'real-front');
  });

  it('enforces per-car URL allowlist and rejects shared placeholders and random external URLs', () => {
    assert.equal(
      isAllowedCarImageUrl('/images/cars/honda-crv-2024/01-front.webp', 'honda-crv-2024'),
      true
    );
    assert.equal(
      isAllowedCarImageUrl('https://res.cloudinary.com/demo/image/upload/v1/cars/honda-crv-2024/front.webp'),
      true
    );
    assert.equal(isAllowedCarImageUrl('/images/seed/car-front.webp'), false);
    assert.equal(
      isAllowedCarImageUrl('/images/cars/toyota-vios-2024/01-front.webp', 'honda-crv-2024'),
      false
    );
    assert.equal(
      isAllowedCarImageUrl('https://images.unsplash.com/photo-123456'),
      false
    );
  });
});

describe('Server-side car image upload validation & WebP conversion', () => {
  it('rejects unsupported MIME types and undersized dimensions (< 800x533)', async () => {
    const tinyPng = await sharp({
      create: { width: 640, height: 480, channels: 3, background: { r: 20, g: 40, b: 80 } },
    })
      .png()
      .toBuffer();

    await assert.rejects(
      () => validateAndConvertCarImageToWebp(tinyPng, 'image/gif'),
      (err: unknown) =>
        err instanceof ImageUploadValidationError && /Unsupported image type/i.test(err.message)
    );

    await assert.rejects(
      () => validateAndConvertCarImageToWebp(tinyPng, 'image/png'),
      (err: unknown) =>
        err instanceof ImageUploadValidationError && err.code === 'DIMENSIONS_TOO_SMALL'
    );
  });

  it('accepts valid >= 1200x800 JPEG/PNG and converts to 3:2 WebP + 800px thumb', async () => {
    const validPng = await sharp({
      create: { width: 1280, height: 860, channels: 3, background: { r: 8, g: 42, b: 84 } },
    })
      .png()
      .toBuffer();

    const result = await validateAndConvertCarImageToWebp(validPng, 'image/png');
    assert.equal(result.format, 'webp');
    assert.equal(result.width, 1280);
    assert.equal(result.height, 853);
    assert.equal(result.thumbWidth, 800);
    assert.equal(result.thumbHeight, 533);
    assert.ok(result.bytes > 0);
    assert.equal(result.warnings.length, 0);
  });
});

describe('Malaysian demo catalog & idempotent seed (SEED_DEMO_CARS flag)', () => {
  it('has 10 base cars (unchanged) + 22 demo cars including Perodua Axia, Mazda MX-5 roadster, MPV and Pickup categories', () => {
    assert.equal(SEED_BASE_CARS.length, 10);
    assert.equal(SEED_DEMO_CARS.length, 22);
    assert.equal(SEED_ALL_CARS.length, 32);

    assert.ok(SEED_BASE_CARS.every((c) => c.isDemo === false));
    assert.ok(SEED_DEMO_CARS.every((c) => c.isDemo === true));

    const axia = SEED_DEMO_CARS.find((c) => c.slug === 'perodua-axia-2024');
    assert.ok(axia, 'Perodua Axia must exist in demo catalog');

    const mx5 = SEED_BASE_CARS.find((c) => c.slug === 'mazda-mx5-2024');
    assert.equal(mx5?.bodyStyle, 'roadster');
    assert.equal(mx5?.seats, 2);

    const vios = SEED_BASE_CARS.find((c) => c.slug === 'toyota-vios-2024');
    assert.equal(vios?.categorySlug, 'economy');
    assert.equal(vios?.pricing.dailyRate, 120);

    const catSlugs = SEED_CATEGORIES.map((c) => c.slug);
    assert.ok(catSlugs.includes('mpv'));
    assert.ok(catSlugs.includes('pickup'));
  });

  it('defaults to seeding ONLY the 10 base cars when SEED_DEMO_CARS is false', async () => {
    const { mockDb, carsStore, imagesStore } = createInMemorySeedDb();

    const summary = await upsertSeedCatalog(mockDb, SEED_CATEGORIES, undefined, {
      includeDemoCars: false,
    });

    assert.equal(summary.demoCarsIncluded, false);
    assert.equal(carsStore.size, 10);
    assert.equal(imagesStore.size, 30); // 10 cars * 3 illustrative angles
    assert.ok([...carsStore.values()].every((c) => c.isDemo === false));
    assert.ok([...imagesStore.values()].every((i) => i.isIllustrative === true));
  });

  it('seeds all 32 cars behind includeDemoCars=true, never duplicates on re-run, preserves real photos, and cleans demo cars cleanly', async () => {
    const { mockDb, carsStore, imagesStore } = createInMemorySeedDb();

    // Simulate a car that already has a real admin-uploaded photo on Cloudinary
    carsStore.set('honda-crv-2024', {
      id: 'car-honda-crv-2024',
      slug: 'honda-crv-2024',
      isDemo: false,
    });
    imagesStore.set(
      'car-honda-crv-2024::https://res.cloudinary.com/demo/image/upload/cars/honda-crv-2024/real-front.webp',
      {
        id: 'real-1',
        carId: 'car-honda-crv-2024',
        url: 'https://res.cloudinary.com/demo/image/upload/cars/honda-crv-2024/real-front.webp',
        sortOrder: 0,
        isPrimary: true,
        isIllustrative: false,
        angle: 'FRONT',
      }
    );

    const run1 = await upsertSeedCatalog(mockDb, SEED_CATEGORIES, undefined, {
      includeDemoCars: true,
    });
    assert.equal(run1.demoCarsIncluded, true);
    assert.equal(run1.carsSkippedRealPhotos, 1);
    assert.equal(carsStore.size, 32);
    // 31 cars * 3 illustrative + 1 preserved real photo for honda-crv-2024
    assert.equal(imagesStore.size, 31 * 3 + 1);

    // Re-running must produce zero duplicate rows
    const run2 = await upsertSeedCatalog(mockDb, SEED_CATEGORIES, undefined, {
      includeDemoCars: true,
    });
    assert.equal(run2.carsSkippedRealPhotos, 1);
    assert.equal(carsStore.size, 32);
    assert.equal(imagesStore.size, 31 * 3 + 1);

    // Removing demo cars before launch leaves all 10 base cars untouched
    const removedCount = await removeDemoCars(mockDb);
    assert.equal(removedCount, 22);
    assert.equal(carsStore.size, 10);
  });
});

describe('Car WebP assets on disk (32 cars — gallery + 800px card thumbs)', () => {
  it('verifies every car has valid EXIF-free WebP images within photographic size and 3:2 dimension budgets', async () => {
    for (const car of SEED_ALL_CARS) {
      const dir = path.join(process.cwd(), 'public', 'images', 'cars', car.slug);
      const largeFiles = ['01-front.webp', '02-side.webp', '03-rear.webp'];
      for (const fileName of largeFiles) {
        const fullPath = path.join(dir, fileName);
        assert.ok(fs.existsSync(fullPath), `Missing ${fullPath}`);
        const size = fs.statSync(fullPath).size;
        assert.ok(size < 400 * 1024, `${fileName} for ${car.slug} exceeds 400KB (${size}B)`);

        const meta = await sharp(fullPath).metadata();
        assert.equal(meta.format, 'webp');
        assert.equal(meta.width, 1600);
        assert.equal(meta.height, 1067);
        assert.equal(meta.exif, undefined, `${fileName} must not contain EXIF`);
      }

      for (const thumbFile of ['01-front-thumb.webp', '02-side-thumb.webp']) {
        const thumbPath = path.join(dir, thumbFile);
        assert.ok(fs.existsSync(thumbPath), `Missing ${thumbPath}`);
        const thumbSize = fs.statSync(thumbPath).size;
        assert.ok(thumbSize < 150 * 1024, `${thumbFile} for ${car.slug} exceeds 150KB (${thumbSize}B)`);
        const thumbMeta = await sharp(thumbPath).metadata();
        assert.equal(thumbMeta.format, 'webp');
        assert.equal(thumbMeta.width, 800);
        assert.ok(
          thumbMeta.height === 533 || thumbMeta.height === 534,
          `${thumbFile} for ${car.slug} must have 3:2 height (533 or 534), got ${thumbMeta.height}`
        );
        assert.equal(thumbMeta.exif, undefined);
      }
    }
  });
});
