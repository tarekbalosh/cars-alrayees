import { NextRequest, NextResponse } from 'next/server';
import { BookingService } from '@/core/services';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, private',
};

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Public status polling looks up by bookingNumber only (prevents internal ID enumeration)
    const booking = await BookingService.getBookingByNumber(id);

    if (!booking) {
      return NextResponse.json(
        { success: false, message: 'Booking not found' },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    let status = booking.status;
    if (
      status === 'PENDING_PAYMENT' &&
      booking.expiresAt &&
      booking.expiresAt.getTime() <= Date.now()
    ) {
      try {
        await BookingService.updateBookingStatus(booking.id, 'EXPIRED');
        status = 'EXPIRED';
      } catch {
        status = 'EXPIRED';
      }
    }

    // Minimal non-PII response for frontend polling while Fiuu webhook confirms payment
    return NextResponse.json(
      {
        success: true,
        status,
        bookingNumber: booking.bookingNumber,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error: unknown) {
    console.error('Error fetching booking status:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
