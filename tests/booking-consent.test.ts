import test, { describe, mock } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { POLICY_VERSION } from '@/config/legal';
import { validateBookingTermsConsent } from '@/lib/validations/bookingConsent';
import { POST } from '@/app/api/bookings/route';
import { BookingService } from '@/core/services';
import { fiuuPaymentService } from '@/infrastructure/payments/fiuu';
import type {
  BookingWithRelations,
  CreateBookingInput,
  CreateCustomerInput,
} from '@/core/domain';

const baseBookingPayload = {
  carId: 'car_test_1',
  firstName: 'Ahmad',
  lastName: 'Zaki',
  email: 'ahmad@example.com',
  phone: '+60123456789',
  pickupDate: '2026-12-01',
  pickupTime: '10:00',
  returnDate: '2026-12-03',
  returnTime: '10:00',
  pickupLocation: 'Main Office',
  returnLocation: 'Main Office',
};

describe('validateBookingTermsConsent', () => {
  test('rejects missing, false, or non-boolean truthy accepted_terms values', () => {
    const invalidInputs = [
      null,
      undefined,
      {},
      { accepted_terms: false },
      { accepted_terms: 'true' },
      { accepted_terms: 1 },
      { acceptedTerms: true },
    ];

    for (const payload of invalidInputs) {
      const result = validateBookingTermsConsent(payload);
      assert.equal(result.ok, false);
      if (!result.ok) {
        assert.equal(result.code, 'TERMS_NOT_ACCEPTED');
      }
    }
  });

  test('accepts strict accepted_terms: true and returns timestamp + POLICY_VERSION', () => {
    const fixedNow = new Date('2026-11-28T01:00:00.000Z');
    const result = validateBookingTermsConsent({ accepted_terms: true }, fixedNow);
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.termsAcceptedAt.toISOString(), fixedNow.toISOString());
      assert.equal(result.termsVersion, POLICY_VERSION);
    }
  });
});

describe('POST /api/bookings server-side consent enforcement', () => {
  test('rejects booking creation with HTTP 400 when accepted_terms is missing or false', async () => {
    const processSpy = mock.method(BookingService, 'processBooking', async () => {
      throw new Error('BookingService.processBooking should not be called');
    });
    const paymentSpy = mock.method(fiuuPaymentService, 'createPayment', async () => {
      throw new Error('fiuuPaymentService.createPayment should not be called');
    });

    try {
      for (const extra of [{}, { accepted_terms: false }, { accepted_terms: 'true' }]) {
        const request = new NextRequest('http://localhost:3000/api/bookings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...baseBookingPayload, ...extra }),
        });

        const response = await POST(request);
        assert.equal(response.status, 400);

        const json = await response.json();
        assert.equal(json.success, false);
        assert.equal(json.code, 'TERMS_NOT_ACCEPTED');
      }

      assert.equal(processSpy.mock.callCount(), 0);
      assert.equal(paymentSpy.mock.callCount(), 0);
    } finally {
      processSpy.mock.restore();
      paymentSpy.mock.restore();
    }
  });

  test('accepts booking when accepted_terms is true and persists termsVersion & termsAcceptedAt', async () => {
    let capturedBookingInput: CreateBookingInput | null = null;

    const processSpy = mock.method(
      BookingService,
      'processBooking',
      async (
        _customerInput: CreateCustomerInput,
        bookingInput: CreateBookingInput
      ): Promise<BookingWithRelations> => {
        capturedBookingInput = bookingInput;
        return {
          id: 'bk_test_123',
          bookingNumber: 'BK-20261128-0001',
          customerId: 'cust_test_1',
          carId: bookingInput.carId,
          pickupDate: bookingInput.pickupDate,
          pickupTime: bookingInput.pickupTime,
          returnDate: bookingInput.returnDate,
          returnTime: bookingInput.returnTime,
          pickupLocation: bookingInput.pickupLocation,
          returnLocation: bookingInput.returnLocation,
          rentalAmount: 400,
          depositAmount: 300,
          taxAmount: 0,
          discountAmount: 0,
          totalAmount: 700,
          currency: 'MYR',
          status: 'PENDING_PAYMENT',
          customerNotes: null,
          adminNotes: null,
          termsAcceptedAt: bookingInput.termsAcceptedAt,
          termsVersion: bookingInput.termsVersion,
          createdAt: new Date(),
          updatedAt: new Date(),
          paidAt: null,
          cancelledAt: null,
          completedAt: null,
          expiresAt: null,
          customer: {
            id: 'cust_test_1',
            firstName: 'Ahmad',
            lastName: 'Zaki',
            fullName: 'Ahmad Zaki',
            email: 'ahmad@example.com',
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
          },
          car: {
            id: 'car_test_1',
            brand: 'Toyota',
            model: 'Camry',
            year: 2024,
            slug: 'toyota-camry-2024',
          },
        };
      }
    );

    const paymentSpy = mock.method(fiuuPaymentService, 'createPayment', async () => ({
      paymentUrl: 'https://payment.merchant.razer.com/RMS/pay/test/',
      parameters: { orderid: 'BK-20261128-0001', amount: '700.00' },
    }));

    try {
      const before = Date.now();
      const request = new NextRequest('http://localhost:3000/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...baseBookingPayload, accepted_terms: true }),
      });

      const response = await POST(request);
      const after = Date.now();

      assert.equal(response.status, 200);
      assert.equal(processSpy.mock.callCount(), 1);
      assert.equal(paymentSpy.mock.callCount(), 1);

      assert.ok(capturedBookingInput, 'Booking input should be passed to BookingService');
      const savedInput = capturedBookingInput as CreateBookingInput;
      assert.equal(savedInput.termsVersion, POLICY_VERSION);
      assert.ok(savedInput.termsAcceptedAt instanceof Date);
      assert.ok(
        savedInput.termsAcceptedAt.getTime() >= before &&
          savedInput.termsAcceptedAt.getTime() <= after,
        'termsAcceptedAt should be recorded at request time'
      );

      const json = await response.json();
      assert.equal(json.success, true);
      assert.equal(json.booking.termsVersion, POLICY_VERSION);
      assert.equal(
        json.booking.termsAcceptedAt,
        savedInput.termsAcceptedAt.toISOString()
      );
    } finally {
      processSpy.mock.restore();
      paymentSpy.mock.restore();
    }
  });
});
