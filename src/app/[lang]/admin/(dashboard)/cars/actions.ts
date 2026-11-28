'use server';

import { prisma } from '@/infrastructure/database/prisma';
import { invalidateCarCatalogCache } from '@/lib/cache';
import { requireAdminSession } from '@/lib/auth';
import {
  CarImageAngle,
  CarImageSource,
  FuelType,
  Transmission,
} from '@prisma/client';
import { z } from 'zod/v4';
import {
  CAR_IMAGE_ANGLES,
  CAR_IMAGE_SOURCES,
  isAllowedCarImageUrl,
  MAX_CAR_IMAGES,
  sanitizeCarSlug,
} from '@/lib/car-images';

export interface CarImagePayload {
  id?: string;
  url: string;
  publicId?: string | null;
  altEn: string;
  altAr?: string | null;
  angle: CarImageAngle;
  sortOrder: number;
  isPrimary: boolean;
  isIllustrative?: boolean;
  source?: CarImageSource;
  author?: string | null;
  license?: string | null;
  sourceUrl?: string | null;
  attributionRequired?: boolean;
  blurDataUrl?: string | null;
}

export interface ActionResult {
  ok: boolean;
  errorCode?: string;
}

const carImagePayloadSchema = z.object({
  id: z.string().optional(),
  url: z
    .string()
    .trim()
    .min(1, 'Image URL is required')
    .refine((u) => isAllowedCarImageUrl(u), {
      message:
        'External or shared placeholder image URLs are not allowed. Upload car photos through the media uploader.',
    }),
  publicId: z.string().nullable().optional(),
  altEn: z.string().trim().min(2, 'Alt text is required for every image'),
  altAr: z.string().trim().nullable().optional(),
  angle: z.enum(CAR_IMAGE_ANGLES),
  sortOrder: z.number().int().min(0),
  isPrimary: z.boolean(),
  isIllustrative: z.boolean().optional(),
  source: z.enum(CAR_IMAGE_SOURCES).optional(),
  author: z.string().trim().max(240).nullable().optional(),
  license: z.string().trim().max(240).nullable().optional(),
  sourceUrl: z.string().trim().max(500).nullable().optional(),
  attributionRequired: z.boolean().optional(),
  blurDataUrl: z.string().nullable().optional(),
});

const carImagesListSchema = z
  .array(carImagePayloadSchema)
  .max(MAX_CAR_IMAGES, `A maximum of ${MAX_CAR_IMAGES} images is allowed per car.`);

function normalizeSubmittedImages(images: CarImagePayload[]) {
  const parsed = carImagesListSchema.parse(images);
  const seenUrls = new Set<string>();
  const unique = parsed.filter((img) => {
    if (seenUrls.has(img.url)) return false;
    seenUrls.add(img.url);
    return true;
  });

  return unique.map((img, idx) => ({
    url: img.url,
    publicId: img.publicId ?? null,
    altEn: img.altEn.trim(),
    altAr: img.altAr?.trim() || null,
    angle: img.angle,
    sortOrder: idx,
    isPrimary: idx === 0,
    isIllustrative: img.isIllustrative ?? false,
    source: img.source ?? 'OWN',
    author: img.author?.trim() || null,
    license: img.license?.trim() || null,
    sourceUrl: img.sourceUrl?.trim() || null,
    attributionRequired: img.attributionRequired ?? false,
    blurDataUrl: img.blurDataUrl ?? null,
  }));
}

function revalidateCarRoutes(slug?: string) {
  invalidateCarCatalogCache(slug);
}

const DEFAULT_ADMIN_PAGE_SIZE = 20;

export async function getCars(options?: { page?: number; pageSize?: number }) {
  await requireAdminSession();

  const page = Math.max(1, Math.floor(options?.page ?? 1));
  const pageSize = Math.min(
    50,
    Math.max(1, Math.floor(options?.pageSize ?? DEFAULT_ADMIN_PAGE_SIZE))
  );
  const skip = (page - 1) * pageSize;

  const [items, total] = await Promise.all([
    prisma.car.findMany({
      skip,
      take: pageSize,
      select: {
        id: true,
        brand: true,
        model: true,
        year: true,
        isAvailable: true,
        category: {
          select: {
            nameAr: true,
            nameEn: true,
          },
        },
        images: {
          orderBy: [{ sortOrder: 'asc' }, { isPrimary: 'desc' }],
          select: {
            id: true,
            carId: true,
            url: true,
            isPrimary: true,
            sortOrder: true,
            isIllustrative: true,
            angle: true,
          },
        },
        _count: { select: { bookings: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.car.count(),
  ]);

  return { items, total, page, pageSize };
}

export async function deleteCar(id: string): Promise<ActionResult> {
  await requireAdminSession();

  const existing = await prisma.car.findUnique({
    where: { id },
    select: { slug: true, _count: { select: { bookings: true } } },
  });

  if (!existing) {
    return { ok: false, errorCode: 'NOT_FOUND' };
  }

  if (existing._count.bookings > 0) {
    return { ok: false, errorCode: 'CAR_HAS_BOOKINGS' };
  }

  await prisma.car.delete({
    where: { id },
  });

  revalidateCarRoutes(existing.slug);
  return { ok: true };
}

export async function createCar(
  data: Record<string, string>,
  images: CarImagePayload[]
) {
  await requireAdminSession();

  const descriptionEn = (data.descriptionEn ?? '').trim();
  const descriptionAr = (data.descriptionAr ?? '').trim();
  if (!descriptionEn || !descriptionAr) {
    throw new Error('Both English and Arabic descriptions are required.');
  }

  const normalizedImages = normalizeSubmittedImages(images);
  const slugBase = sanitizeCarSlug(`${data.brand}-${data.model}-${data.year}`);
  const slug = `${slugBase}-${Date.now().toString(36)}`;

  const car = await prisma.car.create({
    data: {
      brand: data.brand.trim(),
      model: data.model.trim(),
      year: parseInt(data.year, 10),
      slug,
      descriptionEn,
      descriptionAr,
      transmission: data.transmission as Transmission,
      fuelType: data.fuelType as FuelType,
      seats: parseInt(data.seats, 10),
      doors: parseInt(data.doors, 10),
      engine: data.engine.trim(),
      luggageCapacity: parseInt(data.luggageCapacity, 10),
      isAvailable: data.isAvailable === 'true',
      categoryId: data.categoryId,
      pricing: {
        create: {
          dailyRate: parseFloat(data.dailyRate),
          weeklyRate: parseFloat(data.weeklyRate),
          monthlyRate: parseFloat(data.monthlyRate),
          securityDeposit: parseFloat(data.securityDeposit),
        },
      },
      images:
        normalizedImages.length > 0
          ? { create: normalizedImages }
          : undefined,
    },
  });

  revalidateCarRoutes(car.slug);
  return car.id;
}

export async function getCarById(id: string) {
  await requireAdminSession();

  return prisma.car.findUnique({
    where: { id },
    include: {
      images: { orderBy: [{ sortOrder: 'asc' }, { isPrimary: 'desc' }] },
      pricing: true,
    },
  });
}

export async function updateCar(
  id: string,
  data: Record<string, string>,
  images: CarImagePayload[]
) {
  await requireAdminSession();

  const descriptionEn = (data.descriptionEn ?? '').trim();
  const descriptionAr = (data.descriptionAr ?? '').trim();
  if (!descriptionEn || !descriptionAr) {
    throw new Error('Both English and Arabic descriptions are required.');
  }

  const normalizedImages = normalizeSubmittedImages(images);

  const car = await prisma.$transaction(async (tx) => {
    const updated = await tx.car.update({
      where: { id },
      data: {
        brand: data.brand.trim(),
        model: data.model.trim(),
        year: parseInt(data.year, 10),
        descriptionEn,
        descriptionAr,
        transmission: data.transmission as Transmission,
        fuelType: data.fuelType as FuelType,
        seats: parseInt(data.seats, 10),
        doors: parseInt(data.doors, 10),
        engine: data.engine.trim(),
        luggageCapacity: parseInt(data.luggageCapacity, 10),
        isAvailable: data.isAvailable === 'true',
        categoryId: data.categoryId,
        pricing: {
          upsert: {
            update: {
              dailyRate: parseFloat(data.dailyRate),
              weeklyRate: parseFloat(data.weeklyRate),
              monthlyRate: parseFloat(data.monthlyRate),
              securityDeposit: parseFloat(data.securityDeposit),
            },
            create: {
              dailyRate: parseFloat(data.dailyRate),
              weeklyRate: parseFloat(data.weeklyRate),
              monthlyRate: parseFloat(data.monthlyRate),
              securityDeposit: parseFloat(data.securityDeposit),
            },
          },
        },
      },
    });

    await tx.carImage.deleteMany({ where: { carId: id } });
    if (normalizedImages.length > 0) {
      await tx.carImage.createMany({
        data: normalizedImages.map((img) => ({
          carId: id,
          ...img,
        })),
      });
    }

    return updated;
  });

  revalidateCarRoutes(car.slug);
  return car.id;
}

export async function toggleCarStatus(id: string, isAvailable: boolean) {
  await requireAdminSession();

  const updated = await prisma.car.update({
    where: { id },
    data: { isAvailable },
    select: { slug: true },
  });

  revalidateCarRoutes(updated.slug);
}
