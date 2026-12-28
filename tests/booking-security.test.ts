import test, { describe, mock } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { POST as createBookingPost } from '@/app/api/bookings/route';
import { GET as getBookingById } from '@/app/api/bookings/[id]/route';
import { POST as cancelBookingPost } from '@/app/api/bookings/[id]/cancel/route';
import { GET as getBookingStatus } from '@/app/api/bookings/[id]/status/route';
import { GET as paymentReturnGet } from '@/app/api/payments/return/route';
import { BookingService } from '@/core/services';
import {
  FiuuPaymentService,
  fiuuPaymentService,
  PaymentGatewayNotConfiguredError,
} from '@/infrastructure/payments/fiuu';
import prisma from '@/infrastructure/database/prisma';
import { generateBookingNumber } from '@/lib/utils';
import robots from '@/app/robots';
import type {
  BookingWithRelations,
  CarWithDetails,
  Customer,
} from '@/core/domain';

describe('Booking API Authorization & PII Protection', () => {
  test('POST /api/bookings/[id]/cancel rejects unauthenticated requests with 401', async () => {
    const updateSpy = mock.method(BookingService, 'updateBookingStatus', async () => {
      throw new Error('updateBookingStatus must never be called for unauthenticated users');
    });

    try {
      const req = new NextRequest('http://localhost:3000/api/bookings/bk_1/cancel', {
        method: 'POST',
      });
      const res = await cancelBookingPost(req, {
        params: Promise.resolve({ id: 'bk_1' }),
      });

      assert.equal(res.status, 401);
      const body = await res.json();
      assert.equal(body.success, false);
      assert.equal(updateSpy.mock.callCount(), 0);
    } finally {
      updateSpy.mock.restore();
    }
  });

  test('GET /api/bookings/[id] rejects unauthenticated requests with 401 (blocks PII IDOR)', async () => {
    const getSpy = mock.method(BookingService, 'getBookingById', async () => {
      throw new Error('getBookingById must never be called for unauthenticated users');
    });

    try {
      const req = new NextRequest('http://localhost:3000/api/bookings/BKG-20261228-AABBCCDD');
      const res = await getBookingById(req, {
        params: Promise.resolve({ id: 'BKG-20261228-AABBCCDD' }),
      });

      assert.equal(res.status, 401);
      const body = await res.json();
      assert.equal(body.success, false);
      assert.equal(getSpy.mock.callCount(), 0);
    } finally {
      getSpy.mock.restore();
    }
  });

  test('GET /api/bookings/[id]/status returns non-PII status and lazily expires stale pending bookings', async () => {
    let updatedStatus: string | null = null;
    const findSpy = mock.method(
      BookingService,
      'getBookingByNumber',
      async () =>
        ({
          id: 'bk_expired_1',
          bookingNumber: 'BKG-20261228-11223344',
          status: 'PENDING_PAYMENT',
          expiresAt: new Date(Date.now() - 60_000),
          customer: {
            email: 'secret@example.com',
            phone: '+60123456789',
            firstName: 'Secret',
            lastName: 'User',
          },
        }) as unknown as BookingWithRelations
    );
    const updateSpy = mock.method(
      BookingService,
      'updateBookingStatus',
      async (_id: string, status: string) => {
        updatedStatus = status;
        return { id: 'bk_expired_1', status } as unknown as BookingWithRelations;
      }
    );

    try {
      const req = new NextRequest(
        'http://localhost:3000/api/bookings/BKG-20261228-11223344/status'
      );
      const res = await getBookingStatus(req, {
        params: Promise.resolve({ id: 'BKG-20261228-11223344' }),
      });

      assert.equal(res.status, 200);
      assert.ok(res.headers.get('cache-control')?.includes('no-store'));
      const json = await res.json();
      assert.deepEqual(json, {
        success: true,
        status: 'EXPIRED',
        bookingNumber: 'BKG-20261228-11223344',
      });
      assert.equal(updatedStatus, 'EXPIRED');
      // Ensure zero PII leaked
      assert.equal('customer' in json, false);
      assert.equal('email' in json, false);
    } finally {
      findSpy.mock.restore();
      updateSpy.mock.restore();
    }
  });
});

describe('POST /api/bookings Validation, Fiuu Pre-Check & Customer Integrity', () => {
  test('rejects malformed email, phone, and time fields via Zod with HTTP 400', async () => {
    const req = new NextRequest('http://localhost:3000/api/bookings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': '10.0.0.50',
      },
      body: JSON.stringify({
        carId: 'car_1',
        firstName: 'Ali',
        lastName: 'Hassan',
        email: 'not-an-email',
        phone: '123',
        pickupDate: '2026-12-01',
        pickupTime: '99:99',
        returnDate: '2026-12-03',
        returnTime: '10:00',
        pickupLocation: 'Main Office',
        returnLocation: 'Main Office',
        accepted_terms: true,
      }),
    });

    const res = await createBookingPost(req);
    assert.equal(res.status, 400);
    const json = await res.json();
    assert.equal(json.success, false);
    assert.equal(json.code, 'VALIDATION_ERROR');
  });

  test('FiuuPaymentService rejects createPayment when credentials are missing and POST /api/bookings releases booking', async () => {
    const unconfiguredFiuu = new FiuuPaymentService({
      merchantId: '',
      verifyKey: '',
      secretKey: '',
    });

    assert.equal(unconfiguredFiuu.isConfigured(), false);
    await assert.rejects(
      () =>
        unconfiguredFiuu.createPayment({
          id: 'bk_1',
          bookingNumber: 'BKG-20261228-ABCD1234',
          customerId: 'c_1',
          totalAmount: 500,
          currency: 'MYR',
          customer: {
            firstName: 'Ali',
            fullName: 'Ali Hassan',
            email: 'ali@example.com',
            phone: '+60123456789',
          },
        } as unknown as BookingWithRelations),
      (err: unknown) => err instanceof PaymentGatewayNotConfiguredError
    );

    let rolledBackId: string | null = null;
    let rolledBackStatus: string | null = null;

    const processSpy = mock.method(
      BookingService,
      'processBooking',
      async () =>
        ({
          id: 'bk_rollback_1',
          bookingNumber: 'BKG-20261228-55667788',
          totalAmount: 500,
          termsAcceptedAt: new Date(),
          termsVersion: '2026-12-11-v2',
          expiresAt: new Date(Date.now() + 1800_000),
        }) as unknown as BookingWithRelations
    );
    const fiuuSpy = mock.method(fiuuPaymentService, 'createPayment', async () => {
      throw new PaymentGatewayNotConfiguredError();
    });
    const updateSpy = mock.method(
      BookingService,
      'updateBookingStatus',
      async (id: string, status: string) => {
        rolledBackId = id;
        rolledBackStatus = status;
        return { id, status } as unknown as BookingWithRelations;
      }
    );

    try {
      const req = new NextRequest('http://localhost:3000/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '10.0.0.51',
        },
        body: JSON.stringify({
          carId: 'car_1',
          firstName: 'Ali',
          lastName: 'Hassan',
          email: 'ali@example.com',
          phone: '+60123456789',
          pickupDate: '2026-12-01',
          pickupTime: '10:00',
          returnDate: '2026-12-03',
          returnTime: '10:00',
          pickupLocation: 'Main Office',
          returnLocation: 'Main Office',
          accepted_terms: true,
        }),
      });

      const res = await createBookingPost(req);
      assert.equal(res.status, 503);
      const json = await res.json();
      assert.equal(json.code, 'PAYMENT_GATEWAY_NOT_CONFIGURED');
      assert.equal(rolledBackId, 'bk_rollback_1');
      assert.equal(rolledBackStatus, 'EXPIRED');
    } finally {
      processSpy.mock.restore();
      fiuuSpy.mock.restore();
      updateSpy.mock.restore();
    }
  });

  test('BookingService.processBooking preserves existing customer profile and sets expiresAt', async () => {
    const existingCustomer: Customer = {
      id: 'cust_existing',
      firstName: 'Original',
      lastName: 'Owner',
      fullName: 'Original Owner',
      email: 'owner@example.com',
      phone: '+60199999999',
      dateOfBirth: null,
      nationality: 'Malaysian',
      passportOrIdNumber: 'A1234567',
      drivingLicenseNumber: 'DL-9999',
      drivingLicenseExpiry: null,
      address: '123 Verified Street',
      city: 'Kuala Lumpur',
      state: 'WP',
      postcode: '50450',
      country: 'Malaysia',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const fakeCar = {
      id: 'car_safe_1',
      brand: 'Honda',
      model: 'City',
      year: 2024,
      slug: 'honda-city-2024',
      isAvailable: true,
      pricing: {
        id: 'p_1',
        carId: 'car_safe_1',
        dailyRate: 150,
        weeklyRate: 900,
        monthlyRate: 3000,
        securityDeposit: 500,
        currency: 'MYR',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    } as unknown as CarWithDetails;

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

    let createdExpiresAt: unknown = null;
    let capturedOverlapQuery: Record<string, unknown> | null = null;

    const findCustomerSpy = mock.method(
      svc.customerRepo,
      'findByEmail',
      async () => existingCustomer
    );
    const updateCustomerSpy = mock.method(svc.customerRepo, 'update', async () => {
      throw new Error('Existing customer profile must NOT be overwritten by unauthenticated booking');
    });
    const findCarSpy = mock.method(svc.carRepo, 'findById', async () => fakeCar);
    const originalFindFirst = prisma.booking.findFirst;
    (prisma.booking as unknown as {
      findFirst: (args: Record<string, unknown>) => Promise<null>;
    }).findFirst = async (args: Record<string, unknown>) => {
      capturedOverlapQuery = args;
      return null;
    };
    const createBookingSpy = mock.method(
      svc.bookingRepo,
      'create',
      async (data: Record<string, unknown>) => {
        createdExpiresAt = data.expiresAt;
        return { id: 'bk_safe_1' };
      }
    );
    const findBookingSpy = mock.method(
      svc.bookingRepo,
      'findById',
      async () =>
        ({
          id: 'bk_safe_1',
          bookingNumber: 'BKG-20261228-99887766',
          customerId: existingCustomer.id,
          carId: fakeCar.id,
          totalAmount: 800,
          expiresAt: createdExpiresAt as Date,
          customer: existingCustomer,
          car: fakeCar,
        }) as unknown as BookingWithRelations
    );

    try {
      const before = Date.now();
      await BookingService.processBooking(
        {
          firstName: 'Attacker',
          lastName: 'Overwrite',
          email: 'OWNER@EXAMPLE.COM',
          phone: '+60111111111',
        },
        {
          customerId: '',
          carId: fakeCar.id,
          pickupDate: new Date('2026-12-01'),
          pickupTime: '10:00',
          returnDate: new Date('2026-12-03'),
          returnTime: '10:00',
          pickupLocation: 'Main Office',
          returnLocation: 'Main Office',
          termsAcceptedAt: new Date(),
          termsVersion: '2026-12-11-v2',
        }
      );

      assert.equal(updateCustomerSpy.mock.callCount(), 0);
      assert.ok(createdExpiresAt instanceof Date);
      assert.ok((createdExpiresAt as Date).getTime() > before);
      // Verify overlap query inspects PENDING_PAYMENT expiration
      const queryText = JSON.stringify(capturedOverlapQuery);
      assert.ok(queryText.includes('expiresAt'));
      assert.ok(queryText.includes('PENDING_PAYMENT'));
    } finally {
      findCustomerSpy.mock.restore();
      updateCustomerSpy.mock.restore();
      findCarSpy.mock.restore();
      (prisma.booking as unknown as { findFirst: typeof originalFindFirst }).findFirst =
        originalFindFirst;
      createBookingSpy.mock.restore();
      findBookingSpy.mock.restore();
    }
  });
});

describe('Booking Numbers, Locale Return Redirect, and Robots Rules', () => {
  test('generateBookingNumber produces unique, unguessable references within Fiuu 32-char limit', () => {
    const generated = new Set<string>();
    for (let i = 0; i < 100; i++) {
      const ref = generateBookingNumber();
      assert.match(ref, /^BKG-\d{8}-[0-9A-F]{8}$/);
      assert.ok(ref.length <= 32);
      generated.add(ref);
    }
    assert.equal(generated.size, 100);
  });

  test('GET /api/payments/return preserves Arabic locale when lang=ar is supplied', async () => {
    const verifySpy = mock.method(fiuuPaymentService, 'verifyWebhookSignature', () => false);
    try {
      const req = new NextRequest(
        'http://localhost:3000/api/payments/return?lang=ar&orderid=BKG-20261228-AABBCCDD&status=00'
      );
      const res = await paymentReturnGet(req);
      assert.equal(res.status, 307);
      const location = res.headers.get('location') ?? '';
      assert.ok(
        location.includes('/ar/payment/pending?orderid=BKG-20261228-AABBCCDD'),
        `Expected Arabic redirect, got: ${location}`
      );
    } finally {
      verifySpy.mock.restore();
    }
  });

  test('robots.ts disallows localized /en/admin/ and /ar/admin/ routes', () => {
    const config = robots();
    const rules = Array.isArray(config.rules) ? config.rules[0] : config.rules;
    const disallow = Array.isArray(rules.disallow)
      ? rules.disallow
      : [rules.disallow];
    assert.ok(disallow.includes('/api/'));
    assert.ok(disallow.includes('/admin/'));
    assert.ok(disallow.includes('/en/admin/'));
    assert.ok(disallow.includes('/ar/admin/'));
  });
});
