import type { Car, CarImage, CarWithDetails, CarFilters, CarSort, CarPricing } from '@/core/domain';
import type { CarRepository } from '@/core/repositories';
import prisma from '@/infrastructure/database/prisma';
import { normalizeCarImagesForCar } from '@/lib/car-images';
import type { Prisma } from '@prisma/client';

function mapPricing(pricing: { dailyRate: Prisma.Decimal; weeklyRate: Prisma.Decimal; monthlyRate: Prisma.Decimal; securityDeposit: Prisma.Decimal } & Record<string, unknown>) {
  return {
    ...pricing,
    dailyRate: Number(pricing.dailyRate),
    weeklyRate: Number(pricing.weeklyRate),
    monthlyRate: Number(pricing.monthlyRate),
    securityDeposit: Number(pricing.securityDeposit),
  } as unknown as CarPricing;
}

function mapCarWithDetails(car: Record<string, unknown> & { id: string; pricing?: Record<string, unknown> | null; images?: CarImage[] }): CarWithDetails {
  const result = car as unknown as CarWithDetails;
  if (car.pricing) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    result.pricing = mapPricing(car.pricing as any);
  }
  result.images = normalizeCarImagesForCar(car.id, result.images ?? []);
  return result;
}

const carInclude = {
  category: true,
  images: { orderBy: [{ sortOrder: 'asc' as const }, { isPrimary: 'desc' as const }] },
  pricing: true,
};

/**
 * Fallback include when querying a database before the additive
 * `source` / `license` / `blur_data_url` migration has been applied.
 */
const legacyCarInclude = {
  category: true,
  images: {
    orderBy: [{ sortOrder: 'asc' as const }, { isPrimary: 'desc' as const }],
    select: {
      id: true,
      carId: true,
      url: true,
      publicId: true,
      altAr: true,
      altEn: true,
      angle: true,
      isPrimary: true,
      isIllustrative: true,
      sortOrder: true,
      createdAt: true,
    },
  },
  pricing: true,
};

function isMissingColumnError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; message?: string };
  return (
    err.code === 'P2022' ||
    (typeof err.message === 'string' &&
      /column .* does not exist/i.test(err.message))
  );
}

async function withLegacyCarImageFallback<T>(
  primaryQuery: () => Promise<T>,
  fallbackQuery: () => Promise<T>
): Promise<T> {
  try {
    return await primaryQuery();
  } catch (error) {
    if (isMissingColumnError(error)) {
      return await fallbackQuery();
    }
    throw error;
  }
}

export class PrismaCarRepository implements CarRepository {
  async findAll(filters?: CarFilters, sort?: CarSort): Promise<CarWithDetails[]> {
    const where: Prisma.CarWhereInput = {};

    if (filters) {
      if (filters.categorySlug) {
        where.category = { slug: filters.categorySlug };
      }
      if (filters.transmission) {
        where.transmission = filters.transmission;
      }
      if (filters.fuelType) {
        where.fuelType = filters.fuelType;
      }
      if (filters.isAvailable !== undefined) {
        where.isAvailable = filters.isAvailable;
      }
      if (filters.search) {
        where.OR = [
          { brand: { contains: filters.search, mode: 'insensitive' } },
          { model: { contains: filters.search, mode: 'insensitive' } },
          { descriptionEn: { contains: filters.search, mode: 'insensitive' } },
          { descriptionAr: { contains: filters.search, mode: 'insensitive' } },
        ];
      }
      if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
        where.pricing = {};
        if (filters.minPrice !== undefined) {
          where.pricing.dailyRate = { gte: filters.minPrice };
        }
        if (filters.maxPrice !== undefined) {
          where.pricing.dailyRate = {
            ...(where.pricing.dailyRate as object),
            lte: filters.maxPrice,
          };
        }
      }
    }

    const orderBy: Prisma.CarOrderByWithRelationInput = {};
    if (sort) {
      switch (sort.field) {
        case 'price':
          orderBy.pricing = { dailyRate: sort.order };
          break;
        case 'year':
          orderBy.year = sort.order;
          break;
        case 'name':
          orderBy.brand = sort.order;
          break;
      }
    } else {
      orderBy.createdAt = 'desc';
    }

    const cars = await withLegacyCarImageFallback(
      () =>
        prisma.car.findMany({
          where,
          include: carInclude,
          orderBy,
        }),
      () =>
        prisma.car.findMany({
          where,
          include: legacyCarInclude,
          orderBy,
        })
    );

    return cars.map(mapCarWithDetails);
  }

  async findById(id: string): Promise<CarWithDetails | null> {
    const car = await withLegacyCarImageFallback(
      () =>
        prisma.car.findUnique({
          where: { id },
          include: carInclude,
        }),
      () =>
        prisma.car.findUnique({
          where: { id },
          include: legacyCarInclude,
        })
    );
    return car ? mapCarWithDetails(car) : null;
  }

  async findBySlug(slug: string): Promise<CarWithDetails | null> {
    const car = await withLegacyCarImageFallback(
      () =>
        prisma.car.findUnique({
          where: { slug },
          include: carInclude,
        }),
      () =>
        prisma.car.findUnique({
          where: { slug },
          include: legacyCarInclude,
        })
    );
    return car ? mapCarWithDetails(car) : null;
  }

  async findFeatured(): Promise<CarWithDetails[]> {
    const cars = await withLegacyCarImageFallback(
      () =>
        prisma.car.findMany({
          where: { isFeatured: true, isAvailable: true },
          include: carInclude,
          orderBy: { createdAt: 'desc' },
        }),
      () =>
        prisma.car.findMany({
          where: { isFeatured: true, isAvailable: true },
          include: legacyCarInclude,
          orderBy: { createdAt: 'desc' },
        })
    );
    return cars.map(mapCarWithDetails);
  }

  async create(data: Omit<Car, 'id' | 'createdAt' | 'updatedAt'>): Promise<Car> {
    return prisma.car.create({
      data: {
        brand: data.brand,
        model: data.model,
        year: data.year,
        slug: data.slug,
        descriptionAr: data.descriptionAr,
        descriptionEn: data.descriptionEn,
        transmission: data.transmission,
        fuelType: data.fuelType,
        seats: data.seats,
        doors: data.doors,
        engine: data.engine,
        luggageCapacity: data.luggageCapacity,
        features: data.features,
        isFeatured: data.isFeatured,
        isAvailable: data.isAvailable,
        categoryId: data.categoryId,
      },
    }) as unknown as Car;
  }

  async update(id: string, data: Partial<Car>): Promise<Car> {
    return prisma.car.update({
      where: { id },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      data: data as any,
    }) as unknown as Car;
  }

  async delete(id: string): Promise<void> {
    await prisma.car.delete({ where: { id } });
  }
}
