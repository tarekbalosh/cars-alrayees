import { NextRequest, NextResponse } from 'next/server';
import { BookingService } from '@/core/services';
import { getAdminSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, private',
};

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const { id } = await params;

    // Try by ID first, then fallback to bookingNumber for admin lookups
    let booking = await BookingService.getBookingById(id);
    if (!booking) {
      booking = await BookingService.getBookingByNumber(id);
    }

    if (!booking) {
      return NextResponse.json(
        { success: false, message: 'Booking not found' },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      {
        success: true,
        booking: {
          id: booking.id,
          bookingNumber: booking.bookingNumber,
          status: booking.status,
          pickupDate: booking.pickupDate,
          returnDate: booking.returnDate,
          totalAmount: booking.totalAmount,
          currency: booking.currency,
          expiresAt: booking.expiresAt,
          car: {
            brand: booking.car?.brand,
            model: booking.car?.model,
            year: booking.car?.year,
          },
          customer: {
            firstName: booking.customer?.firstName,
            lastName: booking.customer?.lastName,
            email: booking.customer?.email,
          },
        },
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error: unknown) {
    console.error('Error fetching booking:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
