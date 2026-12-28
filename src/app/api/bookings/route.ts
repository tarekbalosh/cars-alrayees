import { NextRequest, NextResponse } from 'next/server';
import { BookingService } from '@/core/services';
import {
  fiuuPaymentService,
  PaymentGatewayNotConfiguredError,
} from '@/infrastructure/payments/fiuu';
import { CreateBookingInput, CreateCustomerInput } from '@/core/domain';
import { validateBookingTermsConsent } from '@/lib/validations/bookingConsent';
import { createBookingRequestSchema } from '@/lib/validations';
import { getCompanySettings } from '@/lib/company-settings';
import { POLICY_VERSION } from '@/config/legal';
import { createRateLimiter, getRequestClientKey } from '@/lib/admin-security';
import {
  calculateValidatedDaysFromDates,
  RentalDurationValidationError,
} from '@/lib/rental-pricing';

const bookingCreateRateLimiter = createRateLimiter({
  maxRequests: 20,
  windowMs: 15 * 60 * 1000, // 20 booking attempts per 15 minutes per IP
});

export async function POST(request: NextRequest) {
  let createdBookingId: string | null = null;

  try {
    const rate = bookingCreateRateLimiter.check(
      getRequestClientKey(request, 'booking')
    );
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          code: 'RATE_LIMITED',
          message: 'Too many booking attempts. Please wait a moment and try again.',
        },
        {
          status: 429,
          headers: { 'Retry-After': String(rate.retryAfterSeconds) },
        }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json(
        {
          success: false,
          code: 'INVALID_BODY',
          message: 'Invalid JSON request body.',
        },
        { status: 400 }
      );
    }

    // Resolve active policy version from company settings (fallback safely to static POLICY_VERSION)
    let activePolicyVersion: string = POLICY_VERSION;
    try {
      const companySettings = await getCompanySettings();
      if (companySettings.policyVersion?.trim()) {
        activePolicyVersion = companySettings.policyVersion.trim();
      }
    } catch {
      activePolicyVersion = POLICY_VERSION;
    }

    // Server-side enforcement: reject booking unless explicit consent is sent
    const consent = validateBookingTermsConsent(body, new Date(), activePolicyVersion);
    if (!consent.ok) {
      return NextResponse.json(
        {
          success: false,
          code: consent.code,
          message: consent.message,
        },
        { status: 400 }
      );
    }

    // Strict Zod schema validation (strips any client-supplied price/total/amount fields)
    const parsed = createBookingRequestSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        {
          success: false,
          code: 'VALIDATION_ERROR',
          message: firstIssue?.message || 'Invalid booking details provided.',
        },
        { status: 400 }
      );
    }

    const validData = parsed.data;

    const customerInput: CreateCustomerInput = {
      firstName: validData.firstName,
      lastName: validData.lastName,
      email: validData.email,
      phone: validData.phone,
      dateOfBirth: validData.dateOfBirth,
      nationality: validData.nationality,
      passportOrIdNumber: validData.passportOrIdNumber,
      drivingLicenseNumber: validData.drivingLicenseNumber,
      drivingLicenseExpiry: validData.drivingLicenseExpiry,
      address: validData.address,
      city: validData.city,
      state: validData.state,
      postcode: validData.postcode,
      country: validData.country,
    };

    const pickupDate = new Date(validData.pickupDate);
    const returnDate = new Date(validData.returnDate);

    // Server-side duration guard: reject inverted, missing, or out-of-range rental durations
    // and explicitly ignore any client-supplied price/total/amount fields.
    calculateValidatedDaysFromDates(pickupDate, returnDate);

    const bookingInput: CreateBookingInput = {
      customerId: '', // will be filled by service
      carId: validData.carId,
      pickupDate,
      pickupTime: validData.pickupTime,
      returnDate,
      returnTime: validData.returnTime,
      pickupLocation: validData.pickupLocation,
      returnLocation: validData.returnLocation,
      customerNotes: validData.customerNotes,
      termsAcceptedAt: consent.termsAcceptedAt,
      termsVersion: consent.termsVersion,
    };

    // Process Booking (Validates availability, calculates price, generates booking number)
    const booking = await BookingService.processBooking(customerInput, bookingInput);
    createdBookingId = booking.id;

    // Initialize Fiuu Payment (throws 503 if Fiuu credentials are missing)
    const paymentSession = await fiuuPaymentService.createPayment(booking, {
      locale: validData.locale,
    });

    return NextResponse.json({
      success: true,
      booking: {
        id: booking.id,
        bookingNumber: booking.bookingNumber,
        totalAmount: booking.totalAmount,
        termsAcceptedAt: booking.termsAcceptedAt,
        termsVersion: booking.termsVersion,
        expiresAt: booking.expiresAt,
      },
      payment: paymentSession,
    });
  } catch (error: unknown) {
    // If payment gateway initialization failed after booking creation, release the car immediately
    if (createdBookingId) {
      await BookingService.updateBookingStatus(createdBookingId, 'EXPIRED').catch(
        () => undefined
      );
    }

    if (error instanceof RentalDurationValidationError) {
      return NextResponse.json(
        { success: false, code: error.code, message: error.message },
        { status: 400 }
      );
    }

    if (error instanceof PaymentGatewayNotConfiguredError) {
      return NextResponse.json(
        { success: false, code: error.code, message: error.message },
        { status: error.status }
      );
    }

    console.error('Booking Creation Error:', error);
    const message =
      error instanceof Error ? error.message : 'Failed to create booking';
    return NextResponse.json({ success: false, message }, { status: 400 });
  }
}
