import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import type { Prisma } from '@prisma/client';
import prisma from '@/infrastructure/database/prisma';
import type {
  CarFilters,
  CarImage,
  CarPricing,
  CarSort,
  CarWithDetails,
  Category,
} from '@/core/domain';
import {
  normalizeCarImagesForCar,
} from '@/lib/car-images';
import {
  CACHE_TAGS,
  CACHE_TTL_SECONDS,
  getCarCacheTag,
} from '@/lib/cache';

function mapPricing(
  pricing: {
    dailyRate: Prisma.Decimal | number;
    weeklyRate: Prisma.Decimal | number;
    monthlyRate: Prisma.Decimal | number;
    securityDeposit: Prisma.Decimal | number;
  } & Record<string, unknown>
): CarPricing {
  return {
    ...pricing,
    dailyRate: Number(pricing.dailyRate),
    weeklyRate: Number(pricing.weeklyRate),
    monthlyRate: Number(pricing.monthlyRate),
    securityDeposit: Number(pricing.securityDeposit),
  } as unknown as CarPricing;
}

function mapCarCardRecord(
  car: Record<string, unknown> & {
    id: string;
    pricing?: Record<string, unknown> | null;
    images?: CarImage[];
  }
): CarWithDetails {
  const result = { ...car } as unknown as CarWithDetails;
  if (car.pricing) {
    result.pricing = mapPricing(
      car.pricing as Parameters<typeof mapPricing>[0]
    );
  }
  result.images = normalizeCarImagesForCar(car.id, result.images ?? []);
  return result;
}

/**
 * Compact select for vehicle cards (Home & Fleet listing).
 * Avoids transferring long descriptions, feature arrays, and all secondary images.
 */
const publicCarCardSelect = {
  id: true,
  brand: true,
  model: true,
  year: true,
  slug: true,
  transmission: true,
  fuelType: true,
  seats: true,
  doors: true,
  engine: true,
  luggageCapacity: true,
  isFeatured: true,
  isAvailable: true,
  isDemo: true,
  categoryId: true,
  category: {
    select: {
      id: true,
      nameAr: true,
      nameEn: true,
      slug: true,
    },
  },
  pricing: {
    select: {
      id: true,
      carId: true,
      dailyRate: true,
      weeklyRate: true,
      monthlyRate: true,
      currency: true,
      securityDeposit: true,
    },
  },
  images: {
    orderBy: [{ sortOrder: 'asc' as const }, { isPrimary: 'desc' as const }],
    take: 2,
    select: {
      id: true,
      carId: true,
      url: true,
      altAr: true,
      altEn: true,
      angle: true,
      isPrimary: true,
      isIllustrative: true,
      source: true,
      blurDataUrl: true,
      sortOrder: true,
    },
  },
} satisfies Prisma.CarSelect;

const publicCarDetailSelect = {
  id: true,
  brand: true,
  model: true,
  year: true,
  slug: true,
  descriptionAr: true,
  descriptionEn: true,
  transmission: true,
  fuelType: true,
  seats: true,
  doors: true,
  engine: true,
  luggageCapacity: true,
  features: true,
  isFeatured: true,
  isAvailable: true,
  isDemo: true,
  categoryId: true,
  createdAt: true,
  updatedAt: true,
  category: {
    select: {
      id: true,
      nameAr: true,
      nameEn: true,
      slug: true,
    },
  },
  pricing: {
    select: {
      id: true,
      carId: true,
      dailyRate: true,
      weeklyRate: true,
      monthlyRate: true,
      currency: true,
      securityDeposit: true,
    },
  },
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
      source: true,
      author: true,
      license: true,
      sourceUrl: true,
      attributionRequired: true,
      blurDataUrl: true,
      sortOrder: true,
    },
  },
} satisfies Prisma.CarSelect;

export async function queryFeaturedCarsDirect(
  limit = 4
): Promise<CarWithDetails[]> {
  const cars = await prisma.car.findMany({
    where: { isFeatured: true, isAvailable: true },
    select: publicCarCardSelect,
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
  return cars.map((car) =>
    mapCarCardRecord(car as unknown as Parameters<typeof mapCarCardRecord>[0])
  );
}

export const getCachedFeaturedCars = unstable_cache(
  async (limit = 4) => queryFeaturedCarsDirect(limit),
  ['public-featured-cars'],
  {
    tags: [CACHE_TAGS.cars, CACHE_TAGS.categories],
    revalidate: CACHE_TTL_SECONDS.cars,
  }
);

export async function queryPublicCarsDirect(
  filters?: CarFilters,
  sort?: CarSort
): Promise<CarWithDetails[]> {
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

  const cars = await prisma.car.findMany({
    where,
    select: publicCarCardSelect,
    orderBy,
  });

  return cars.map((car) =>
    mapCarCardRecord(car as unknown as Parameters<typeof mapCarCardRecord>[0])
  );
}

const getCachedPublicCarsInternal = unstable_cache(
  async (
    categorySlug: string,
    transmission: string,
    fuelType: string,
    isAvailable: string,
    search: string,
    sortField: string,
    sortOrder: string
  ) => {
    const filters: CarFilters = {
      categorySlug: categorySlug || undefined,
      transmission: (transmission || undefined) as CarFilters['transmission'],
      fuelType: (fuelType || undefined) as CarFilters['fuelType'],
      isAvailable:
        isAvailable === 'true'
          ? true
          : isAvailable === 'false'
            ? false
            : undefined,
      search: search || undefined,
    };
    const sort: CarSort | undefined =
      sortField && (sortOrder === 'asc' || sortOrder === 'desc')
        ? { field: sortField as CarSort['field'], order: sortOrder }
        : undefined;

    return queryPublicCarsDirect(filters, sort);
  },
  ['public-cars-list'],
  {
    tags: [CACHE_TAGS.cars, CACHE_TAGS.categories],
    revalidate: CACHE_TTL_SECONDS.cars,
  }
);

export function getCachedPublicCars(
  filters?: CarFilters,
  sort?: CarSort
): Promise<CarWithDetails[]> {
  return getCachedPublicCarsInternal(
    filters?.categorySlug ?? '',
    filters?.transmission ?? '',
    filters?.fuelType ?? '',
    filters?.isAvailable === undefined ? '' : String(filters.isAvailable),
    filters?.search?.trim().toLowerCase() ?? '',
    sort?.field ?? '',
    sort?.order ?? ''
  );
}

export async function queryCategoriesDirect(): Promise<Category[]> {
  return prisma.category.findMany({
    select: {
      id: true,
      nameAr: true,
      nameEn: true,
      slug: true,
      descriptionAr: true,
      descriptionEn: true,
      icon: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { nameEn: 'asc' },
  });
}

export const getCachedCategories = unstable_cache(
  async () => queryCategoriesDirect(),
  ['public-categories'],
  {
    tags: [CACHE_TAGS.categories],
    revalidate: CACHE_TTL_SECONDS.categories,
  }
);

export async function queryCarBySlugDirect(
  slug: string
): Promise<CarWithDetails | null> {
  const car = await prisma.car.findUnique({
    where: { slug },
    select: publicCarDetailSelect,
  });
  return car
    ? mapCarCardRecord(car as unknown as Parameters<typeof mapCarCardRecord>[0])
    : null;
}

/**
 * Cached public car details (deduplicated per-request via `React.cache` AND cached
 * across requests via `unstable_cache` with per-car + `cars` tags).
 */
export const getCachedCarBySlug = cache(async (slug: string) => {
  const cachedFetch = unstable_cache(
    async () => queryCarBySlugDirect(slug),
    ['public-car-detail', slug],
    {
      tags: [CACHE_TAGS.cars, getCarCacheTag(slug)],
      revalidate: CACHE_TTL_SECONDS.carDetail,
    }
  );
  return cachedFetch();
});

/**
 * Live (NEVER cross-request cached) car lookup for the booking checkout page.
 * Uses only `React.cache` to deduplicate `generateMetadata` + page render in the same request.
 */
export const getLiveCarBySlug = cache(async (slug: string) => {
  return queryCarBySlugDirect(slug);
});

export async function queryPhotoCreditCarsDirect(): Promise<CarWithDetails[]> {
  const cars = await prisma.car.findMany({
    where: {
      images: {
        some: {
          OR: [{ attributionRequired: true }, { source: { not: 'OWN' } }],
        },
      },
    },
    select: {
      id: true,
      brand: true,
      model: true,
      year: true,
      slug: true,
      images: {
        orderBy: [{ sortOrder: 'asc' }, { isPrimary: 'desc' }],
        select: {
          id: true,
          carId: true,
          url: true,
          angle: true,
          isPrimary: true,
          isIllustrative: true,
          source: true,
          author: true,
          license: true,
          sourceUrl: true,
          attributionRequired: true,
          sortOrder: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return cars as unknown as CarWithDetails[];
}

export const getCachedPhotoCreditCars = unstable_cache(
  async () => queryPhotoCreditCarsDirect(),
  ['public-photo-credits'],
  {
    tags: [CACHE_TAGS.photoCredits, CACHE_TAGS.cars],
    revalidate: CACHE_TTL_SECONDS.photoCredits,
  }
);

export async function querySitemapCarsDirect(): Promise<
  Array<{ slug: string; updatedAt: Date }>
> {
  return prisma.car.findMany({
    select: {
      slug: true,
      updatedAt: true,
    },
    orderBy: { updatedAt: 'desc' },
  });
}

export const getCachedSitemapCars = unstable_cache(
  async () => querySitemapCarsDirect(),
  ['public-sitemap-cars'],
  {
    tags: [CACHE_TAGS.sitemap, CACHE_TAGS.cars],
    revalidate: CACHE_TTL_SECONDS.sitemap,
  }
);
