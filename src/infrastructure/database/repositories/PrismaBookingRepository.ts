import type { Prisma } from '@prisma/client';
import type {
  Booking,
  CreateBookingInput,
  BookingStatus,
  BookingWithRelations,
} from '@/core/domain';
import type { BookingRepository } from '@/core/repositories';
import prisma from '@/infrastructure/database/prisma';

const BOOKING_RELATIONS_INCLUDE = {
  customer: true,
  car: { include: { images: true, pricing: true } },
  payments: true,
} as const;

type PrismaBookingRow = Prisma.BookingGetPayload<Record<string, never>>;
type PrismaBookingWithRelationsRow = Prisma.BookingGetPayload<{
  include: typeof BOOKING_RELATIONS_INCLUDE;
}>;

function mapBooking(booking: PrismaBookingRow): Booking {
  return {
    id: booking.id,
    bookingNumber: booking.bookingNumber,
    customerId: booking.customerId,
    carId: booking.carId,
    pickupDate: booking.pickupDate,
    pickupTime: booking.pickupTime,
    returnDate: booking.returnDate,
    returnTime: booking.returnTime,
    pickupLocation: booking.pickupLocation,
    returnLocation: booking.returnLocation,
    rentalAmount: Number(booking.rentalAmount),
    depositAmount: Number(booking.depositAmount),
    taxAmount: Number(booking.taxAmount),
    discountAmount: Number(booking.discountAmount),
    totalAmount: Number(booking.totalAmount),
    currency: booking.currency,
    status: booking.status as BookingStatus,
    customerNotes: booking.customerNotes,
    adminNotes: booking.adminNotes,
    termsAcceptedAt: booking.termsAcceptedAt,
    termsVersion: booking.termsVersion,
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
    paidAt: booking.paidAt,
    cancelledAt: booking.cancelledAt,
    completedAt: booking.completedAt,
    expiresAt: booking.expiresAt,
  };
}

function mapBookingWithRelations(
  booking: PrismaBookingWithRelationsRow
): BookingWithRelations {
  const base = mapBooking(booking);
  return {
    ...base,
    customer: booking.customer,
    car: {
      id: booking.car.id,
      brand: booking.car.brand,
      model: booking.car.model,
      year: booking.car.year,
      slug: booking.car.slug,
      images: booking.car.images.map((img) => ({
        url: img.url,
        isPrimary: img.isPrimary,
      })),
      pricing: booking.car.pricing
        ? {
            dailyRate: Number(booking.car.pricing.dailyRate),
            weeklyRate: Number(booking.car.pricing.weeklyRate),
            monthlyRate: Number(booking.car.pricing.monthlyRate),
            securityDeposit: Number(booking.car.pricing.securityDeposit),
            currency: booking.car.pricing.currency,
          }
        : null,
    },
    payments: booking.payments.map((p) => ({
      ...p,
      amount: Number(p.amount),
      refundAmount: p.refundAmount ? Number(p.refundAmount) : null,
    })),
  };
}

export class PrismaBookingRepository implements BookingRepository {
  async findAll(): Promise<BookingWithRelations[]> {
    const bookings = await prisma.booking.findMany({
      orderBy: { createdAt: 'desc' },
      include: BOOKING_RELATIONS_INCLUDE,
    });
    return bookings.map(mapBookingWithRelations);
  }

  async findById(id: string): Promise<BookingWithRelations | null> {
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: BOOKING_RELATIONS_INCLUDE,
    });
    return booking ? mapBookingWithRelations(booking) : null;
  }

  async findByBookingNumber(
    bookingNumber: string
  ): Promise<BookingWithRelations | null> {
    const booking = await prisma.booking.findUnique({
      where: { bookingNumber },
      include: BOOKING_RELATIONS_INCLUDE,
    });
    return booking ? mapBookingWithRelations(booking) : null;
  }

  async findByCarId(carId: string): Promise<Booking[]> {
    const bookings = await prisma.booking.findMany({
      where: { carId },
      orderBy: { createdAt: 'desc' },
    });
    return bookings.map(mapBooking);
  }

  async create(
    data: CreateBookingInput & {
      bookingNumber: string;
      rentalAmount: number;
      depositAmount: number;
      taxAmount: number;
      discountAmount: number;
      totalAmount: number;
      expiresAt?: Date;
    }
  ): Promise<Booking> {
    const booking = await prisma.booking.create({
      data: {
        bookingNumber: data.bookingNumber,
        customerId: data.customerId,
        carId: data.carId,
        pickupDate: data.pickupDate,
        pickupTime: data.pickupTime,
        returnDate: data.returnDate,
        returnTime: data.returnTime,
        pickupLocation: data.pickupLocation,
        returnLocation: data.returnLocation,
        rentalAmount: data.rentalAmount,
        depositAmount: data.depositAmount,
        taxAmount: data.taxAmount,
        discountAmount: data.discountAmount,
        totalAmount: data.totalAmount,
        currency: data.currency ?? 'MYR',
        customerNotes: data.customerNotes,
        termsAcceptedAt: data.termsAcceptedAt,
        termsVersion: data.termsVersion,
        expiresAt: data.expiresAt ?? null,
        status: 'PENDING_PAYMENT',
      },
    });
    return mapBooking(booking);
  }

  async updateStatus(id: string, status: BookingStatus): Promise<Booking> {
    const timestampPatch: Partial<{
      cancelledAt: Date;
      completedAt: Date;
      paidAt: Date;
    }> = {};

    if (status === 'CANCELLED') {
      timestampPatch.cancelledAt = new Date();
    } else if (status === 'COMPLETED') {
      timestampPatch.completedAt = new Date();
    } else if (status === 'PAID') {
      timestampPatch.paidAt = new Date();
    }

    const booking = await prisma.booking.update({
      where: { id },
      data: { status, ...timestampPatch },
    });
    return mapBooking(booking);
  }

  async delete(id: string): Promise<void> {
    await prisma.booking.delete({ where: { id } });
  }
}
