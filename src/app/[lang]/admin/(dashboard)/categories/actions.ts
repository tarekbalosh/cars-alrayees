'use server';

import { prisma } from '@/infrastructure/database/prisma';
import { invalidateCategoryCatalogCache } from '@/lib/cache';
import { requireAdminSession } from '@/lib/auth';

export interface CategoryActionResult {
  ok: boolean;
  errorCode?: string;
}

function revalidateCategoryRoutes() {
  invalidateCategoryCatalogCache();
}

export async function getCategories() {
  await requireAdminSession();

  return prisma.category.findMany({
    select: {
      id: true,
      nameAr: true,
      nameEn: true,
      slug: true,
      _count: { select: { cars: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createCategory(formData: FormData): Promise<CategoryActionResult> {
  await requireAdminSession();

  const nameAr = String(formData.get('nameAr') ?? '').trim();
  const nameEn = String(formData.get('nameEn') ?? '').trim();

  if (!nameAr || !nameEn) {
    return { ok: false, errorCode: 'MISSING_FIELDS' };
  }

  const baseSlug = nameEn
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `category-${Date.now().toString(36)}`;

  const existing = await prisma.category.findUnique({ where: { slug: baseSlug } });
  const slug = existing ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

  await prisma.category.create({
    data: {
      nameAr,
      nameEn,
      slug,
    },
  });

  revalidateCategoryRoutes();
  return { ok: true };
}

export async function deleteCategory(id: string): Promise<CategoryActionResult> {
  await requireAdminSession();

  const existing = await prisma.category.findUnique({
    where: { id },
    select: { _count: { select: { cars: true } } },
  });

  if (!existing) {
    return { ok: false, errorCode: 'NOT_FOUND' };
  }

  if (existing._count.cars > 0) {
    return { ok: false, errorCode: 'CATEGORY_HAS_CARS' };
  }

  await prisma.category.delete({
    where: { id },
  });

  revalidateCategoryRoutes();
  return { ok: true };
}
