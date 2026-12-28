import { NextRequest, NextResponse } from 'next/server';
import { fiuuPaymentService } from '@/infrastructure/payments/fiuu';

/**
 * Fiuu Return URL handler (browser redirect only).
 *
 * SECURITY INVARIANT:
 * This endpoint MUST NEVER mutate Payment or Booking status in the database.
 * Only the server-to-server Fiuu Callback/Notification endpoint (/api/payments/webhook)
 * is authorized to confirm or update payment and booking statuses after cryptographic
 * skey verification.
 */
export async function POST(request: NextRequest) {
  return handleReturn(request);
}

export async function GET(request: NextRequest) {
  return handleReturn(request);
}

async function handleReturn(request: NextRequest) {
  const requestedLang = request.nextUrl.searchParams.get('lang')?.trim();
  const locale = requestedLang === 'ar' ? 'ar' : 'en';
  const payload: Record<string, string> = {};

  if (request.method === 'POST') {
    try {
      const formData = await request.formData();
      formData.forEach((value, key) => {
        payload[key] = typeof value === 'string' ? value : value.name;
      });
    } catch {
      return NextResponse.redirect(
        new URL(`/${locale}/payment/failed?reason=invalid_payload`, request.url)
      );
    }
  } else {
    request.nextUrl.searchParams.forEach((value, key) => {
      payload[key] = value;
    });
  }

  const orderid = payload.orderid?.trim();
  const status = payload.status?.trim();

  if (!orderid) {
    return NextResponse.redirect(
      new URL(`/${locale}/payment/failed?reason=missing_order`, request.url)
    );
  }

  // Only show the success redirect page when the return payload itself carries a valid
  // Fiuu signature; otherwise show "pending" so forged browser redirects cannot spoof success.
  // Regardless of redirect target, database confirmation occurs exclusively via /api/payments/webhook.
  let resultPath: 'success' | 'pending' | 'failed' = 'failed';
  if (status === '00') {
    resultPath = fiuuPaymentService.verifyWebhookSignature(payload)
      ? 'success'
      : 'pending';
  } else if (status === '22') {
    resultPath = 'pending';
  }

  return NextResponse.redirect(
    new URL(
      `/${locale}/payment/${resultPath}?orderid=${encodeURIComponent(orderid)}`,
      request.url
    )
  );
}
