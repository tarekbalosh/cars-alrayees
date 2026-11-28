import { NextRequest, NextResponse } from 'next/server';
import { BookingService } from '@/core/services';
import { fiuuPaymentService } from '@/infrastructure/payments/fiuu';
import { CreateBookingInput, CreateCustomerInput } from '@/core/domain';
import { validateBookingTermsConsent } from '@/lib/validations/bookingConsent';
import { getCompanySettings } from '@/lib/company-settings';
import { POLICY_VERSION } from '@/config/legal';
import {
  calculateValidatedDaysFromDates,
  RentalDurationValidationError,
} from '@/lib/rental-pricing';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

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

    // In a real app, use Zod for validation here
    const customerInput: CreateCustomerInput = {
      firstName: body.firstName,
      lastName: body.lastName,
      email: body.email,
      phone: body.phone,
      dateOfBirth: body.dateOfBirth ? new Date(body.dateOfBirth) : undefined,
      nationality: body.nationality,
      passportOrIdNumber: body.passportOrIdNumber,
      drivingLicenseNumber: body.drivingLicenseNumber,
      drivingLicenseExpiry: body.drivingLicenseExpiry ? new Date(body.drivingLicenseExpiry) : undefined,
      address: body.address,
      city: body.city,
      state: body.state,
      postcode: body.postcode,
      country: body.country,
    };

    const pickupDate = new Date(body.pickupDate);
    const returnDate = new Date(body.returnDate);

    // Server-side duration guard: reject inverted, missing, or out-of-range rental durations
    // and explicitly ignore any client-supplied price/total/amount fields.
    calculateValidatedDaysFromDates(pickupDate, returnDate);

    const bookingInput: CreateBookingInput = {
      customerId: '', // will be filled by service
      carId: body.carId,
      pickupDate,
      pickupTime: body.pickupTime,
      returnDate,
      returnTime: body.returnTime,
      pickupLocation: body.pickupLocation,
      returnLocation: body.returnLocation,
      customerNotes: body.customerNotes,
      termsAcceptedAt: consent.termsAcceptedAt,
      termsVersion: consent.termsVersion,
    };

    // Process Booking (Validates availability, calculates price, generates booking number)
    const booking = await BookingService.processBooking(customerInput, bookingInput);

    // Initialize Fiuu Payment
    const paymentSession = await fiuuPaymentService.createPayment(booking);

    return NextResponse.json({
      success: true,
      booking: {
        id: booking.id,
        bookingNumber: booking.bookingNumber,
        totalAmount: booking.totalAmount,
        termsAcceptedAt: booking.termsAcceptedAt,
        termsVersion: booking.termsVersion,
      },
      payment: paymentSession
    });

  } catch (error: unknown) {
    if (error instanceof RentalDurationValidationError) {
      return NextResponse.json(
        { success: false, code: error.code, message: error.message },
        { status: 400 }
      );
    }
    console.error('Booking Creation Error:', error);
    const message = error instanceof Error ? error.message : 'Failed to create booking';
    return NextResponse.json({ success: false, message }, { status: 400 });
  }
}
