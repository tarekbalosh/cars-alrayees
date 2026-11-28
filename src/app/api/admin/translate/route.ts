import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod/v4';
import { getAdminSession } from '@/lib/auth';
import { TRANSLATION_CONFIG } from '@/config/media';
import {
  createRateLimiter,
  getRequestClientKey,
  verifyAdminCsrf,
} from '@/lib/admin-security';
import {
  translateAdminText,
  TranslationServiceError,
} from '@/lib/translation-service';

const translateRateLimiter = createRateLimiter({
  maxRequests: TRANSLATION_CONFIG.RATE_LIMIT_MAX_PER_HOUR,
  windowMs: TRANSLATION_CONFIG.RATE_LIMIT_WINDOW_MS,
});

const translatePayloadSchema = z.object({
  text: z.string().trim().min(1).max(TRANSLATION_CONFIG.MAX_LENGTH_BY_FIELD.description),
  direction: z.enum(['en-to-ar', 'ar-to-en']),
  fieldType: z.enum(['name', 'description', 'alt', 'feature']),
});

export async function POST(req: NextRequest) {
  try {
    // 1. Admin authentication
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized', errorCode: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }

    // 2. CSRF / same-origin validation
    const csrf = verifyAdminCsrf(req);
    if (!csrf.valid) {
      return NextResponse.json(
        { error: 'Invalid request origin', errorCode: 'CSRF_REJECTED' },
        { status: 403 }
      );
    }

    // 3. Per-admin hourly rate limit
    const rateKey = getRequestClientKey(req, session.user?.name || 'admin');
    const rate = translateRateLimiter.check(rateKey);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: 'Translation rate limit reached. Please try again later.',
          errorCode: 'RATE_LIMITED',
          retryAfterSeconds: rate.retryAfterSeconds,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(rate.retryAfterSeconds) },
        }
      );
    }

    const rawBody = await req.json().catch(() => null);
    const parsed = translatePayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid translation request', errorCode: 'INVALID_INPUT' },
        { status: 400 }
      );
    }

    const result = await translateAdminText(parsed.data);

    return NextResponse.json({
      translatedText: result.translatedText,
      cached: result.cached,
      provider: result.provider,
    });
  } catch (error: unknown) {
    if (error instanceof TranslationServiceError) {
      return NextResponse.json(
        { error: error.message, errorCode: error.code },
        { status: error.status }
      );
    }
    // Never log raw secrets or upstream payloads
    return NextResponse.json(
      { error: 'Translation service unavailable', errorCode: 'UPSTREAM_FAILED' },
      { status: 502 }
    );
  }
}
