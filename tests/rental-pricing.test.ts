import { describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import {
  buildPricingTierOptions,
  calculateRentalPrice,
  calculateValidatedDaysFromDates,
  clampRentalDays,
  formatRentalBreakdown,
  RentalDurationValidationError,
  validateRentalDaysStrict,
  type CarPricingRates,
} from '@/lib/rental-pricing';
import { POST } from '@/app/api/bookings/route';
import { BookingService } from '@/core/services';
import { fiuuPaymentService } from '@/infrastructure/payments/fiuu';
import prisma from '@/infrastructure/database/prisma';
import type {
  BookingWithRelations,
  CarWithDetails,
  Customer,
} from '@/core/domain';

// Real vehicle pricing from Neon DB: Mitsubishi Xpander 2024
const XPANDER_PRICING: CarPricingRates = {
  dailyRate: 195,
  weeklyRate: 1190,
  monthlyRate: 4300,
  securityDeposit: 800,
  currency: 'MYR',
};

describe('calculateRentalPrice — optimal combination strategy & edge cases', () => {
  it('computes exact optimal pricing across 1, 6, 7, 10, 29, 30, 32, 60, and 90 days', () => {
    const d1 = calculateRentalPrice(XPANDER_PRICING, 1);
    assert.equal(d1.rentalAmount, 195);
    assert.deepEqual(d1.breakdown, { months: 0, weeks: 0, days: 1 });
    assert.equal(d1.showBreakdown, false);

    // 6 days: 6 * 195 = 1170 < weekly 1190 -> 6 daily units
    const d6 = calculateRentalPrice(XPANDER_PRICING, 6);
    assert.equal(d6.rentalAmount, 1170);
    assert.deepEqual(d6.breakdown, { months: 0, weeks: 0, days: 6 });
    assert.equal(d6.cappedToLargerTier, false);
    assert.equal(d6.showBreakdown, true);

    // 6 days when 6 * daily exceeds weeklyRate (e.g. 6 * 150 = 900 > 850) -> capped at weeklyRate
    const d6Capped = calculateRentalPrice(
      { dailyRate: 150, weeklyRate: 850, monthlyRate: 3000 },
      6
    );
    assert.equal(d6Capped.rentalAmount, 850);
    assert.equal(d6Capped.cappedToLargerTier, true);
    assert.deepEqual(d6Capped.breakdown, { months: 0, weeks: 1, days: 0 });

    // 7 days: exact weekly package
    const d7 = calculateRentalPrice(XPANDER_PRICING, 7);
    assert.equal(d7.rentalAmount, 1190);
    assert.deepEqual(d7.breakdown, { months: 0, weeks: 1, days: 0 });
    assert.equal(d7.showBreakdown, false);

    // 10 days: 1 week + 3 days = 1190 + 585 = 1775
    const d10 = calculateRentalPrice(XPANDER_PRICING, 10);
    assert.equal(d10.rentalAmount, 1775);
    assert.deepEqual(d10.breakdown, { months: 0, weeks: 1, days: 3 });
    assert.equal(d10.showBreakdown, true);
    assert.equal(formatRentalBreakdown(d10, 'en'), '1 week + 3 days');
    assert.equal(formatRentalBreakdown(d10, 'ar'), '1 أسبوع + 3 أيام');

    // 29 days: 4w + 1d = 4955 > monthly 4300 -> capped at 1 month package (never exceeds 30d rate!)
    const d29 = calculateRentalPrice(XPANDER_PRICING, 29);
    assert.equal(d29.rentalAmount, 4300);
    assert.equal(d29.cappedToLargerTier, true);
    assert.deepEqual(d29.breakdown, { months: 1, weeks: 0, days: 0 });
    assert.equal(d29.showBreakdown, true);

    // 30 days: exact monthly package
    const d30 = calculateRentalPrice(XPANDER_PRICING, 30);
    assert.equal(d30.rentalAmount, 4300);
    assert.deepEqual(d30.breakdown, { months: 1, weeks: 0, days: 0 });
    assert.equal(d30.showBreakdown, false);

    // 32 days: 1 month + 2 days = 4300 + 390 = 4690
    const d32 = calculateRentalPrice(XPANDER_PRICING, 32);
    assert.equal(d32.rentalAmount, 4690);
    assert.deepEqual(d32.breakdown, { months: 1, weeks: 0, days: 2 });
    assert.equal(d32.showBreakdown, true);
    assert.equal(formatRentalBreakdown(d32, 'en'), '1 month + 2 days');
    assert.equal(formatRentalBreakdown(d32, 'ar'), '1 شهر + يومان');

    // 60 days: 2 months = 8600
    const d60 = calculateRentalPrice(XPANDER_PRICING, 60);
    assert.equal(d60.rentalAmount, 8600);
    assert.deepEqual(d60.breakdown, { months: 2, weeks: 0, days: 0 });
    assert.equal(d60.showBreakdown, true);

    // 90 days: 3 months = 12900
    const d90 = calculateRentalPrice(XPANDER_PRICING, 90);
    assert.equal(d90.rentalAmount, 12900);
    assert.deepEqual(d90.breakdown, { months: 3, weeks: 0, days: 0 });
    assert.equal(d90.showBreakdown, true);
  });

  it('supports switching to exact_tier_only strategy via config option', () => {
    const d7 = calculateRentalPrice(XPANDER_PRICING, 7, { strategy: 'exact_tier_only' });
    assert.equal(d7.rentalAmount, 1190);

    const d10 = calculateRentalPrice(XPANDER_PRICING, 10, { strategy: 'exact_tier_only' });
    assert.equal(d10.rentalAmount, 1950); // strictly 10 * 195

    const d30 = calculateRentalPrice(XPANDER_PRICING, 30, { strategy: 'exact_tier_only' });
    assert.equal(d30.rentalAmount, 4300);

    const d32 = calculateRentalPrice(XPANDER_PRICING, 32, { strategy: 'exact_tier_only' });
    assert.equal(d32.rentalAmount, 6240); // strictly 32 * 195
  });

  it('handles cars missing weekly or monthly rates without inventing numbers or fake savings', () => {
    const noWeekly: CarPricingRates = {
      dailyRate: 200,
      weeklyRate: null,
      monthlyRate: 4500,
    };
    const tiersNoWeekly = buildPricingTierOptions(noWeekly);
    assert.deepEqual(
      tiersNoWeekly.map((t) => t.id),
      ['daily', 'monthly']
    );
    assert.equal(tiersNoWeekly[1].savingsPercent, 25); // 1 - 4500/6000 = 25%
    assert.equal(calculateRentalPrice(noWeekly, 10).rentalAmount, 2000);
    assert.equal(calculateRentalPrice(noWeekly, 30).rentalAmount, 4500);

    const noMonthly: CarPricingRates = {
      dailyRate: 200,
      weeklyRate: 1400, // zero savings vs 200 * 7 = 1400
      monthlyRate: 0,
    };
    const tiersNoMonthly = buildPricingTierOptions(noMonthly);
    assert.deepEqual(
      tiersNoMonthly.map((t) => t.id),
      ['daily', 'weekly']
    );
    assert.equal(tiersNoMonthly[1].savingsPercent, 0); // no savings badge when 0%
    assert.equal(calculateRentalPrice(noMonthly, 30).rentalAmount, 6000);

    const dailyOnly: CarPricingRates = { dailyRate: 180 };
    assert.deepEqual(
      buildPricingTierOptions(dailyOnly).map((t) => t.id),
      ['daily']
    );
    assert.equal(calculateRentalPrice(dailyOnly, 14).rentalAmount, 2520);
  });

  it('gently clamps invalid UI values and strictly rejects invalid durations on server', () => {
    assert.equal(clampRentalDays(0), 1);
    assert.equal(clampRentalDays(-12), 1);
    assert.equal(clampRentalDays('abc'), 1);
    assert.equal(clampRentalDays(150), 90);
    assert.equal(clampRentalDays(10.8), 10);

    for (const bad of [0, -1, 91, 1000, Number.NaN, 3.5]) {
      assert.throws(
        () => validateRentalDaysStrict(bad),
        (err: unknown) => err instanceof RentalDurationValidationError
      );
    }

    // Inverted dates rejected
    assert.throws(
      () =>
        calculateValidatedDaysFromDates(
          new Date('2026-12-10'),
          new Date('2026-12-05')
        ),
      (err: unknown) => err instanceof RentalDurationValidationError
    );

    // > 90 days rejected
    assert.throws(
      () =>
        calculateValidatedDaysFromDates(
          new Date('2026-01-01'),
          new Date('2026-06-01')
        ),
      (err: unknown) => err instanceof RentalDurationValidationError
    );
  });
});

describe('Server-side pricing enforcement & tampered client price rejection', () => {
  it('POST /api/bookings rejects invalid or >90-day durations with HTTP 400', async () => {
    const reqInverted = new NextRequest('http://localhost:3000/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        carId: 'car_xpander',
        firstName: 'Ali',
        lastName: 'Hassan',
        email: 'ali@example.com',
        phone: '+60123456789',
        pickupDate: '2026-12-15',
        pickupTime: '10:00',
        returnDate: '2026-12-10',
        returnTime: '10:00',
        pickupLocation: 'Main Office',
        returnLocation: 'Main Office',
        accepted_terms: true,
      }),
    });

    const resInverted = await POST(reqInverted);
    assert.equal(resInverted.status, 400);
    const bodyInverted = await resInverted.json();
    assert.equal(bodyInverted.code, 'INVALID_RENTAL_DURATION');

    const reqTooLong = new NextRequest('http://localhost:3000/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        carId: 'car_xpander',
        firstName: 'Ali',
        lastName: 'Hassan',
        email: 'ali@example.com',
        phone: '+60123456789',
        pickupDate: '2026-01-01',
        pickupTime: '10:00',
        returnDate: '2026-05-15',
        returnTime: '10:00',
        pickupLocation: 'Main Office',
        returnLocation: 'Main Office',
        accepted_terms: true,
      }),
    });

    const resTooLong = await POST(reqTooLong);
    assert.equal(resTooLong.status, 400);
    const bodyTooLong = await resTooLong.json();
    assert.equal(bodyTooLong.code, 'INVALID_RENTAL_DURATION');
  });

  it('ignores forged client price/totalAmount in POST /api/bookings and sends server-calculated total to Fiuu', async () => {
    const fakeCustomer: Customer = {
      id: 'cust_1',
      firstName: 'Ali',
      lastName: 'Hassan',
      fullName: 'Ali Hassan',
      email: 'ali@example.com',
      phone: '+60123456789',
      dateOfBirth: null,
      nationality: null,
      passportOrIdNumber: null,
      drivingLicenseNumber: null,
      drivingLicenseExpiry: null,
      address: null,
      city: null,
      state: null,
      postcode: null,
      country: 'Malaysia',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const fakeCar = {
      id: 'car_xpander',
      brand: 'Mitsubishi',
      model: 'Xpander',
      year: 2024,
      slug: 'mitsubishi-xpander-2024',
      isAvailable: true,
      pricing: {
        id: 'price_1',
        carId: 'car_xpander',
        dailyRate: 195,
        weeklyRate: 1190,
        monthlyRate: 4300,
        securityDeposit: 800,
        currency: 'MYR',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    } as unknown as CarWithDetails;

    let createdBookingData: Record<string, unknown> | null = null;
    let fiuuReceivedAmount: number | null = null;

    const svc = BookingService as unknown as {
      customerRepo: {
        findByEmail: (email: string) => Promise<Customer | null>;
        update: (id: string, data: unknown) => Promise<Customer>;
      };
      carRepo: { findById: (id: string) => Promise<CarWithDetails | null> };
      bookingRepo: {
        create: (data: Record<string, unknown>) => Promise<{ id: string }>;
        findById: (id: string) => Promise<BookingWithRelations | null>;
      };
    };

    const findCustomerSpy = mock.method(svc.customerRepo, 'findByEmail', async () => fakeCustomer);
    const updateCustomerSpy = mock.method(svc.customerRepo, 'update', async () => fakeCustomer);
    const findCarSpy = mock.method(svc.carRepo, 'findById', async () => fakeCar);
    const originalOverlapFindFirst = prisma.booking.findFirst;
    (prisma.booking as unknown as { findFirst: () => Promise<null> }).findFirst = async () => null;
    const createBookingSpy = mock.method(
      svc.bookingRepo,
      'create',
      async (data: Record<string, unknown>) => {
        createdBookingData = data;
        return { id: 'bk_forged_test' };
      }
    );
    const findBookingSpy = mock.method(svc.bookingRepo, 'findById', async () => ({
      id: 'bk_forged_test',
      bookingNumber: 'BK-20261128-9999',
      customerId: fakeCustomer.id,
      carId: fakeCar.id,
      pickupDate: new Date('2026-12-01'),
      pickupTime: '10:00',
      returnDate: new Date('2026-12-11'),
      returnTime: '10:00',
      pickupLocation: 'Main Office',
      returnLocation: 'Main Office',
      rentalAmount: Number(createdBookingData?.rentalAmount ?? 0),
      depositAmount: Number(createdBookingData?.depositAmount ?? 0),
      taxAmount: 0,
      discountAmount: 0,
      totalAmount: Number(createdBookingData?.totalAmount ?? 0),
      currency: 'MYR',
      status: 'PENDING_PAYMENT',
      customerNotes: null,
      adminNotes: null,
      termsAcceptedAt: new Date(),
      termsVersion: '2026-11-28',
      createdAt: new Date(),
      updatedAt: new Date(),
      paidAt: null,
      cancelledAt: null,
      completedAt: null,
      expiresAt: null,
      customer: fakeCustomer,
      car: fakeCar,
      payments: [],
    })) as unknown as ReturnType<typeof mock.method>;

    const fiuuSpy = mock.method(
      fiuuPaymentService,
      'createPayment',
      async (booking: BookingWithRelations) => {
        fiuuReceivedAmount = booking.totalAmount;
        return {
          paymentUrl: 'https://sandbox.merchant.razer.com/RMS/pay/test/',
          parameters: {
            amount: booking.totalAmount.toFixed(2),
            orderid: booking.bookingNumber,
          },
        };
      }
    );

    try {
      // Malicious client tries to forge totalAmount=1 and rentalAmount=1 for a 10-day booking
      const forgedRequest = new NextRequest('http://localhost:3000/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          carId: 'car_xpander',
          firstName: 'Ali',
          lastName: 'Hassan',
          email: 'ali@example.com',
          phone: '+60123456789',
          pickupDate: '2026-12-01',
          pickupTime: '10:00',
          returnDate: '2026-12-11', // 10 days -> 1 week (1190) + 3 days (585) = 1775 + deposit 800 = 2575
          returnTime: '10:00',
          pickupLocation: 'Main Office',
          returnLocation: 'Main Office',
          accepted_terms: true,
          rentalAmount: 1,
          depositAmount: 0,
          totalAmount: 1,
          amount: '0.01',
        }),
      });

      const res = await POST(forgedRequest);
      assert.equal(res.status, 200);
      const json = await res.json();

      assert.equal(json.success, true);
      // Expected server-calculated values: 1775 rental + 800 deposit = 2575 MYR (NOT 1 MYR!)
      assert.equal(createdBookingData?.['rentalAmount'], 1775);
      assert.equal(createdBookingData?.['depositAmount'], 800);
      assert.equal(createdBookingData?.['totalAmount'], 2575);
      assert.equal(fiuuReceivedAmount, 2575);
      assert.equal(json.payment.parameters.amount, '2575.00');
    } finally {
      findCustomerSpy.mock.restore();
      updateCustomerSpy.mock.restore();
      findCarSpy.mock.restore();
      (prisma.booking as unknown as { findFirst: typeof originalOverlapFindFirst }).findFirst = originalOverlapFindFirst;
      createBookingSpy.mock.restore();
      findBookingSpy.mock.restore();
      fiuuSpy.mock.restore();
    }
  });
});
