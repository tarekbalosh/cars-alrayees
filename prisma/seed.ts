import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { isAllowedCarImageUrl } from '../src/lib/car-images';
import {
  SEED_BASE_CARS,
  SEED_CATEGORIES,
  SEED_DEMO_CARS,
  type SeedCarRecord,
  type SeedCategoryRecord,
} from './data/cars';

export interface SeedPrismaClient {
  category: Pick<PrismaClient['category'], 'upsert'>;
  car: Pick<PrismaClient['car'], 'upsert' | 'deleteMany'>;
  carPricing: Pick<PrismaClient['carPricing'], 'upsert'>;
  carImage: Pick<PrismaClient['carImage'], 'count' | 'deleteMany' | 'upsert'>;
}

export interface SeedOptions {
  /**
   * Explicitly opt-in to inserting the 22 Malaysia demo cars (`isDemo = true`).
   * Defaults to `false` so demo catalog cars NEVER enter production by mistake.
   */
  includeDemoCars?: boolean;
}

export interface SeedSummary {
  categoriesUpserted: number;
  carsUpserted: number;
  demoCarsIncluded: boolean;
  imagesUpserted: number;
  carsSkippedRealPhotos: number;
  legacyPlaceholdersRemoved: number;
}

/**
 * Idempotent, non-destructive seed routine.
 * - Preserves bookings, customers, and any real non-illustrative uploaded car photos.
 * - Removes legacy shared `/images/seed/` placeholder rows so mismatched photos never appear.
 * - Only adds Malaysia demo catalog cars (`isDemo: true`) when `includeDemoCars: true` (`SEED_DEMO_CARS=true`).
 * - Upserts verified per-car illustrative images strictly by `(carId, url)` with zero duplicates on re-run.
 */
export async function upsertSeedCatalog(
  db: SeedPrismaClient,
  categories: readonly SeedCategoryRecord[] = SEED_CATEGORIES,
  cars?: readonly SeedCarRecord[],
  options: SeedOptions = {}
): Promise<SeedSummary> {
  const includeDemoCars = options.includeDemoCars ?? false;
  const targetCars =
    cars ??
    (includeDemoCars
      ? [...SEED_BASE_CARS, ...SEED_DEMO_CARS]
      : [...SEED_BASE_CARS]);

  const categoryIdsBySlug = new Map<string, string>();

  for (const cat of categories) {
    const record = await db.category.upsert({
      where: { slug: cat.slug },
      update: {
        nameAr: cat.nameAr,
        nameEn: cat.nameEn,
        descriptionAr: cat.descriptionAr,
        descriptionEn: cat.descriptionEn,
        icon: cat.icon,
      },
      create: {
        slug: cat.slug,
        nameAr: cat.nameAr,
        nameEn: cat.nameEn,
        descriptionAr: cat.descriptionAr,
        descriptionEn: cat.descriptionEn,
        icon: cat.icon,
      },
    });
    categoryIdsBySlug.set(cat.slug, record.id);
  }

  let imagesUpserted = 0;
  let carsSkippedRealPhotos = 0;
  let legacyPlaceholdersRemoved = 0;

  for (const carData of targetCars) {
    const categoryId = categoryIdsBySlug.get(carData.categorySlug);
    if (!categoryId) {
      throw new Error(
        `Unknown category slug "${carData.categorySlug}" for car "${carData.slug}"`
      );
    }

    const car = await db.car.upsert({
      where: { slug: carData.slug },
      update: {
        brand: carData.brand,
        model: carData.model,
        year: carData.year,
        descriptionAr: carData.descriptionAr,
        descriptionEn: carData.descriptionEn,
        transmission: carData.transmission,
        fuelType: carData.fuelType,
        seats: carData.seats,
        doors: carData.doors,
        engine: carData.engine,
        luggageCapacity: carData.luggageCapacity,
        features: carData.features,
        isFeatured: carData.isFeatured,
        isAvailable: carData.isAvailable,
        isDemo: carData.isDemo,
        categoryId,
      },
      create: {
        brand: carData.brand,
        model: carData.model,
        year: carData.year,
        slug: carData.slug,
        descriptionAr: carData.descriptionAr,
        descriptionEn: carData.descriptionEn,
        transmission: carData.transmission,
        fuelType: carData.fuelType,
        seats: carData.seats,
        doors: carData.doors,
        engine: carData.engine,
        luggageCapacity: carData.luggageCapacity,
        features: carData.features,
        isFeatured: carData.isFeatured,
        isAvailable: carData.isAvailable,
        isDemo: carData.isDemo,
        categoryId,
      },
    });

    await db.carPricing.upsert({
      where: { carId: car.id },
      update: {
        dailyRate: carData.pricing.dailyRate,
        weeklyRate: carData.pricing.weeklyRate,
        monthlyRate: carData.pricing.monthlyRate,
        currency: 'MYR',
        securityDeposit: carData.pricing.securityDeposit,
      },
      create: {
        carId: car.id,
        dailyRate: carData.pricing.dailyRate,
        weeklyRate: carData.pricing.weeklyRate,
        monthlyRate: carData.pricing.monthlyRate,
        currency: 'MYR',
        securityDeposit: carData.pricing.securityDeposit,
      },
    });

    // Clean out legacy shared placeholder images from `/images/seed/` only.
    const removed = await db.carImage.deleteMany({
      where: {
        carId: car.id,
        url: { startsWith: '/images/seed/' },
      },
    });
    legacyPlaceholdersRemoved += removed.count;

    // Never overwrite real admin-uploaded (non-illustrative) vehicle photos with demo illustrations.
    const realPhotoCount = await db.carImage.count({
      where: {
        carId: car.id,
        isIllustrative: false,
      },
    });

    if (realPhotoCount > 0) {
      carsSkippedRealPhotos++;
      continue;
    }

    const sortedImages = [...carData.images].sort(
      (a, b) => a.sortOrder - b.sortOrder
    );
    for (let idx = 0; idx < sortedImages.length; idx++) {
      const img = sortedImages[idx];
      if (!isAllowedCarImageUrl(img.url, carData.slug)) {
        throw new Error(
          `Seed image "${img.url}" is not scoped to car "${carData.slug}" (expected /images/cars/${carData.slug}/... or Cloudinary).`
        );
      }

      await db.carImage.upsert({
        where: {
          carId_url: {
            carId: car.id,
            url: img.url,
          },
        },
        update: {
          altAr: img.altAr,
          altEn: img.altEn,
          angle: img.angle,
          sortOrder: idx,
          isPrimary: idx === 0,
          isIllustrative: img.isIllustrative,
        },
        create: {
          carId: car.id,
          url: img.url,
          altAr: img.altAr,
          altEn: img.altEn,
          angle: img.angle,
          sortOrder: idx,
          isPrimary: idx === 0,
          isIllustrative: img.isIllustrative,
        },
      });
      imagesUpserted++;
    }
  }

  return {
    categoriesUpserted: categories.length,
    carsUpserted: targetCars.length,
    demoCarsIncluded: includeDemoCars,
    imagesUpserted,
    carsSkippedRealPhotos,
    legacyPlaceholdersRemoved,
  };
}

/**
 * Helper to remove all `isDemo = true` cars cleanly before production launch.
 * Leaves non-demo cars and their bookings untouched.
 */
export async function removeDemoCars(
  db: Pick<SeedPrismaClient, 'car'>
): Promise<number> {
  const res = await db.car.deleteMany({
    where: { isDemo: true },
  });
  return res.count;
}

async function main() {
  const includeDemoCars = process.env.SEED_DEMO_CARS === 'true';
  console.log(
    `🌱 Running idempotent car catalog seed (SEED_DEMO_CARS=${includeDemoCars})...`
  );

  const connectionString = process.env.DATABASE_URL;
  const pool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    const summary = await upsertSeedCatalog(prisma, SEED_CATEGORIES, undefined, {
      includeDemoCars,
    });
    console.log('✅ Seed completed successfully:', summary);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

const isDirectExecution =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  (process.argv[1].endsWith('/seed.ts') || process.argv[1].endsWith('\\seed.ts'));

if (isDirectExecution) {
  main().catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  });
}
