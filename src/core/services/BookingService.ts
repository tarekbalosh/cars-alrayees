import type {
  Booking,
  CreateBookingInput,
  BookingStatus,
  BookingWithRelations,
  CreateCustomerInput,
} from '@/core/domain';
import type {
  BookingRepository,
  CarRepository,
  CustomerRepository,
} from '@/core/repositories';
import { PrismaBookingRepository } from '@/infrastructure/database/repositories/PrismaBookingRepository';
import { PrismaCarRepository } from '@/infrastructure/database/repositories/PrismaCarRepository';
import { PrismaCustomerRepository } from '@/infrastructure/database/repositories/PrismaCustomerRepository';
import prisma from '@/infrastructure/database/prisma';
import { PricingService } from './PricingService';
import { calculateValidatedDaysFromDates } from '@/lib/rental-pricing';
import { getPendingBookingExpiryMinutes } from '@/config/pricing';
import { generateBookingNumber } from '@/lib/utils';

class BookingServiceImpl {
  private bookingRepo: BookingRepository;
  private carRepo: CarRepository;
  private customerRepo: CustomerRepository;

  constructor(
    bookingRepo?: BookingRepository,
    carRepo?: CarRepository,
    customerRepo?: CustomerRepository
  ) {
    this.bookingRepo = bookingRepo ?? new PrismaBookingRepository();
    this.carRepo = carRepo ?? new PrismaCarRepository();
    this.customerRepo = customerRepo ?? new PrismaCustomerRepository();
  }

  async processBooking(
    customerInput: CreateCustomerInput,
    bookingInput: CreateBookingInput
  ): Promise<BookingWithRelations> {
    if (!bookingInput.termsAcceptedAt || !bookingInput.termsVersion) {
      throw new Error('Explicit policy acceptance is required to create a booking');
    }

    const now = new Date();
    const expiryMinutes = getPendingBookingExpiryMinutes();
    const expiryMs = expiryMinutes * 60 * 1000;
    const stalePendingCutoff = new Date(now.getTime() - expiryMs);
    const expiresAt = bookingInput.expiresAt ?? new Date(now.getTime() + expiryMs);

    // 1. Validate / Get / Create Customer without allowing unauthenticated profile overwrite
    const normalizedEmail = customerInput.email.trim().toLowerCase();
    let customer = await this.customerRepo.findByEmail(normalizedEmail);
    if (!customer) {
      customer = await this.customerRepo.create({
        ...customerInput,
        email: normalizedEmail,
      });
    }

    // 2. Validate Car Availability
    const car = await this.carRepo.findById(bookingInput.carId);
    if (!car || !car.isAvailable || !car.pricing) {
      throw new Error('Car is not available for booking');
    }

    // 3. Prevent Double Booking
    // Active/paid/confirmed bookings always block; PENDING_PAYMENT blocks only while unexpired
    const overlappingBookings = await prisma.booking.findFirst({
      where: {
        carId: car.id,
        AND: [
          {
            OR: [
              {
                status: {
                  in: ['PAYMENT_PROCESSING', 'PAID', 'CONFIRMED', 'ACTIVE'],
                },
              },
              {
                status: 'PENDING_PAYMENT',
                OR: [
                  { expiresAt: { gt: now } },
                  {
                    expiresAt: null,
                    createdAt: { gt: stalePendingCutoff },
                  },
                ],
              },
            ],
          },
          {
            OR: [
              {
                // Case 1: Requested start is within an existing booking
                pickupDate: { lte: bookingInput.pickupDate },
                returnDate: { gte: bookingInput.pickupDate },
              },
              {
                // Case 2: Requested end is within an existing booking
                pickupDate: { lte: bookingInput.returnDate },
                returnDate: { gte: bookingInput.returnDate },
              },
              {
                // Case 3: Requested dates completely encapsulate an existing booking
                pickupDate: { gte: bookingInput.pickupDate },
                returnDate: { lte: bookingInput.returnDate },
              },
            ],
          },
        ],
      },
    });

    if (overlappingBookings) {
      throw new Error('Car is already booked for the selected dates');
    }

    // 4. Strictly validate duration & recalculate price authoritatively on the server
    //    using database vehicle rates only (ignores any client-submitted amounts).
    const pickup = new Date(bookingInput.pickupDate);
    const returnDate = new Date(bookingInput.returnDate);
    const diffDays = calculateValidatedDaysFromDates(pickup, returnDate);

    const priceCalc = PricingService.calculateForCar(
      {
        dailyRate: Number(car.pricing.dailyRate),
        weeklyRate: Number(car.pricing.weeklyRate),
        monthlyRate: Number(car.pricing.monthlyRate),
      },
      diffDays,
      { strict: true }
    );
    const rentalAmount = priceCalc.rentalAmount;

    const depositAmount = Number(car.pricing.securityDeposit);
    const taxAmount = 0; // Configurable tax
    const discountAmount = 0; // Configurable discount
    const totalAmount = rentalAmount + depositAmount + taxAmount - discountAmount;

    // 5. Generate Cryptographically Unpredictable Booking Number
    const bookingNumber = generateBookingNumber();

    // 6. Create Booking with automatic pending expiration timestamp
    const booking = await this.bookingRepo.create({
      ...bookingInput,
      customerId: customer.id,
      bookingNumber,
      rentalAmount,
      depositAmount,
      taxAmount,
      discountAmount,
      totalAmount,
      expiresAt,
    });

    return (await this.bookingRepo.findById(booking.id))!;
  }

  async getBookings(): Promise<BookingWithRelations[]> {
    return this.bookingRepo.findAll();
  }

  async getBookingById(id: string): Promise<BookingWithRelations | null> {
    return this.bookingRepo.findById(id);
  }

  async getBookingByNumber(bookingNumber: string): Promise<BookingWithRelations | null> {
    return this.bookingRepo.findByBookingNumber(bookingNumber);
  }

  async updateBookingStatus(id: string, status: BookingStatus): Promise<Booking> {
    return this.bookingRepo.updateStatus(id, status);
  }

  /**
   * Marks stale unpaid PENDING_PAYMENT bookings as EXPIRED and cancels their
   * pending payment records so abandoned checkouts never lock vehicle availability.
   */
  async expirePendingBookings(now: Date = new Date()): Promise<number> {
    const expiryMs = getPendingBookingExpiryMinutes() * 60 * 1000;
    const stalePendingCutoff = new Date(now.getTime() - expiryMs);

    const expiredRows = await prisma.booking.findMany({
      where: {
        status: 'PENDING_PAYMENT',
        OR: [
          { expiresAt: { lte: now } },
          { expiresAt: null, createdAt: { lte: stalePendingCutoff } },
        ],
      },
      select: { id: true },
    });

    if (expiredRows.length === 0) {
      return 0;
    }

    const expiredIds = expiredRows.map((row) => row.id);

    await prisma.$transaction([
      prisma.booking.updateMany({
        where: {
          id: { in: expiredIds },
          status: 'PENDING_PAYMENT',
        },
        data: { status: 'EXPIRED' },
      }),
      prisma.payment.updateMany({
        where: {
          bookingId: { in: expiredIds },
          status: 'PENDING',
        },
        data: {
          status: 'CANCELLED',
          failureReason: 'Booking payment window expired',
        },
      }),
    ]);

    return expiredIds.length;
  }
}

export const BookingService = new BookingServiceImpl();
