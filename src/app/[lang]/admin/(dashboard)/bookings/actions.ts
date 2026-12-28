'use server';

import { prisma } from '@/infrastructure/database/prisma';
import { revalidatePath } from 'next/cache';
import { requireAdminSession } from '@/lib/auth';
import { BookingService } from '@/core/services';
import { BookingStatus } from '@prisma/client';

function revalidateBookingRoutes() {
  revalidatePath('/[lang]/admin', 'page');
  revalidatePath('/[lang]/admin/bookings', 'page');
  revalidatePath('/[lang]/admin/customers', 'page');
  revalidatePath('/[lang]/admin/payments', 'page');
}

const DEFAULT_ADMIN_PAGE_SIZE = 20;

export async function getBookings(options?: {
  page?: number;
  pageSize?: number;
}) {
  await requireAdminSession();

  // Lazily expire stale unpaid bookings so the admin table reflects accurate availability
  await BookingService.expirePendingBookings().catch(() => undefined);

  const page = Math.max(1, Math.floor(options?.page ?? 1));
  const pageSize = Math.min(
    50,
    Math.max(1, Math.floor(options?.pageSize ?? DEFAULT_ADMIN_PAGE_SIZE))
  );
  const skip = (page - 1) * pageSize;

  const [items, total] = await Promise.all([
    prisma.booking.findMany({
      skip,
      take: pageSize,
      select: {
        id: true,
        bookingNumber: true,
        status: true,
        pickupDate: true,
        returnDate: true,
        totalAmount: true,
        currency: true,
        car: { select: { brand: true, model: true } },
        customer: { select: { fullName: true, phone: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.booking.count(),
  ]);

  return { items, total, page, pageSize };
}

export async function updateBookingStatus(id: string, status: BookingStatus) {
  await requireAdminSession();

  const timestampPatch: Partial<{
    cancelledAt: Date | null;
    completedAt: Date | null;
    paidAt: Date;
  }> = {};

  if (status === 'CANCELLED') {
    timestampPatch.cancelledAt = new Date();
  } else if (status === 'COMPLETED') {
    timestampPatch.completedAt = new Date();
  } else if (status === 'PAID') {
    timestampPatch.paidAt = new Date();
  }

  await prisma.booking.update({
    where: { id },
    data: {
      status,
      ...timestampPatch,
    },
  });

  revalidateBookingRoutes();
}

export async function deleteBooking(id: string) {
  await requireAdminSession();

  await prisma.$transaction(async (tx) => {
    const payments = await tx.payment.findMany({
      where: { bookingId: id },
      select: { id: true },
    });
    const paymentIds = payments.map((p) => p.id);

    if (paymentIds.length > 0) {
      await tx.paymentEvent.deleteMany({
        where: { paymentId: { in: paymentIds } },
      });
      await tx.payment.deleteMany({
        where: { bookingId: id },
      });
    }

    await tx.booking.delete({
      where: { id },
    });
  });

  revalidateBookingRoutes();
}
