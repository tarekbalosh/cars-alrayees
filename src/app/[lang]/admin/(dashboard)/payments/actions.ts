'use server';

import { prisma } from '@/infrastructure/database/prisma';
import { requireAdminSession } from '@/lib/auth';

const DEFAULT_ADMIN_PAGE_SIZE = 20;

export async function getPayments(options?: {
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
    prisma.payment.findMany({
      skip,
      take: pageSize,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        providerTransactionId: true,
        amount: true,
        currency: true,
        status: true,
        createdAt: true,
        booking: {
          select: {
            customer: { select: { fullName: true } },
            car: { select: { brand: true, model: true } },
          },
        },
      },
    }),
    prisma.payment.count(),
  ]);

  return { items, total, page, pageSize };
}
