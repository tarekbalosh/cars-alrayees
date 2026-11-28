import { NextRequest, NextResponse } from 'next/server';
import { fiuuPaymentService } from '@/infrastructure/payments/fiuu';

async function parseWebhookPayload(
  request: NextRequest
): Promise<Record<string, string> | null> {
  const contentType = request.headers.get('content-type') ?? '';

  try {
    if (contentType.includes('application/json')) {
      const json = (await request.json()) as unknown;
      if (!json || typeof json !== 'object' || Array.isArray(json)) {
        return null;
      }
      const payload: Record<string, string> = {};
      for (const [key, value] of Object.entries(json as Record<string, unknown>)) {
        if (value !== undefined && value !== null) {
          payload[key] = String(value);
        }
      }
      return payload;
    }

    // Fiuu typically sends callbacks as application/x-www-form-urlencoded or multipart/form-data
    const formData = await request.formData();
    const payload: Record<string, string> = {};
    formData.forEach((value, key) => {
      payload[key] = typeof value === 'string' ? value : value.name;
    });
    return payload;
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const payload = await parseWebhookPayload(request);
    if (!payload) {
      return new NextResponse('INVALID_PAYLOAD', {
        status: 400,
        headers: { 'Content-Type': 'text/plain' },
      });
    }

    const result = await fiuuPaymentService.processWebhook(payload);

    return new NextResponse(result.body, {
      status: result.statusCode,
      headers: {
        'Content-Type': 'text/plain',
      },
    });
  } catch (error) {
    console.error('[FIUU WEBHOOK] Unexpected error handling callback:', error);
    return new NextResponse('Internal Server Error', {
      status: 500,
      headers: { 'Content-Type': 'text/plain' },
    });
  }
}
