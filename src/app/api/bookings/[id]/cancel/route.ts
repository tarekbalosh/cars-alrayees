import { NextRequest, NextResponse } from 'next/server';
import { BookingService } from '@/core/services/BookingService';
import { getAdminSession } from '@/lib/auth';
import { verifyAdminCsrf } from '@/lib/admin-security';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, private',
};

const NON_CANCELLABLE_STATUSES = new Set(['COMPLETED', 'REFUNDED']);

export async function POST(
  request: NextRequest,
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

    const csrf = verifyAdminCsrf(request);
    if (!csrf.valid) {
      return NextResponse.json(
        { success: false, message: 'Invalid request origin' },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const { id } = await params;
    const existing =
      (await BookingService.getBookingById(id)) ??
      (await BookingService.getBookingByNumber(id));

    if (!existing) {
      return NextResponse.json(
        { success: false, message: 'Booking not found' },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    if (NON_CANCELLABLE_STATUSES.has(existing.status)) {
      return NextResponse.json(
        {
          success: false,
          message: `Booking with status ${existing.status} cannot be cancelled`,
        },
        { status: 409, headers: NO_STORE_HEADERS }
      );
    }

    const booking = await BookingService.updateBookingStatus(
      existing.id,
      'CANCELLED'
    );
    return NextResponse.json(
      { success: true, booking },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error: unknown) {
    console.error('Cancel Booking Error:', error);
    const message =
      error instanceof Error ? error.message : 'Failed to cancel booking';
    return NextResponse.json(
      { success: false, message },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }
}
