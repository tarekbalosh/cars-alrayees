'use server';

import { prisma } from '@/infrastructure/database/prisma';
import { requireAdminSession } from '@/lib/auth';

const DEFAULT_ADMIN_PAGE_SIZE = 20;

export async function getCustomers(options?: {
  page?: number;
  pageSize?: number;
}) {
  await requireAdminSession();

  const page = Math.max(1, Math.floor(options?.page ?? 1));
  const pageSize = Math.min(
    50,
    Math.max(1, Math.floor(options?.pageSize ?? DEFAULT_ADMIN_PAGE_SIZE))
  );
  const skip = (page - 1) * pageSize;

  const [items, total] = await Promise.all([
    prisma.customer.findMany({
      skip,
      take: pageSize,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        createdAt: true,
        _count: {
          select: {
            bookings: true,
          },
        },
      },
    }),
    prisma.customer.count(),
  ]);

  return { items, total, page, pageSize };
}
