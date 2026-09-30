import { NextRequest, NextResponse } from 'next/server';
import { BookingService } from '@/core/services/BookingService';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const booking = await BookingService.updateBookingStatus(id, 'CANCELLED');
    return NextResponse.json({ success: true, booking });
  } catch (error: any) {
    console.error('Cancel Booking Error:', error);
    return NextResponse.json({ success: false, message: error.message || 'Failed to cancel booking' }, { status: 400 });
  }
}
