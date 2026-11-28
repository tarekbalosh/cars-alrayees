import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod/v4';
import { getAdminSession, issueAdminSessionCookie } from '@/lib/auth';
import {
  ADMIN_LOCKOUT_WINDOW_MS,
  ADMIN_MAX_FAILED_ATTEMPTS,
  changeAdminPassword,
} from '@/lib/admin-credentials';
import {
  createRateLimiter,
  getRequestClientKey,
  verifyAdminCsrf,
} from '@/lib/admin-security';

export const dynamic = 'force-dynamic';

const passwordChangeRateLimiter = createRateLimiter({
  maxRequests: ADMIN_MAX_FAILED_ATTEMPTS,
  windowMs: ADMIN_LOCKOUT_WINDOW_MS,
});

const passwordChangeBodySchema = z.object({
  currentPassword: z.string(),
  newPassword: z.string(),
  confirmPassword: z.string(),
});

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, private',
};

export async function POST(req: NextRequest) {
  try {
    // 1. Verify active admin session (including live DB session_version)
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json(
        { ok: false, errorCode: 'UNAUTHORIZED' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    // 2. Verify same-origin CSRF protection
    const csrf = verifyAdminCsrf(req);
    if (!csrf.valid) {
      return NextResponse.json(
        { ok: false, errorCode: 'CSRF_REJECTED' },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    // 3. Per-admin/IP sliding-window rate limit (5 attempts / 15 min)
    const rateKey = getRequestClientKey(req, session.user?.id || 'admin');
    const rate = passwordChangeRateLimiter.check(rateKey);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          ok: false,
          errorCode: 'RATE_LIMITED',
          retryAfterSeconds: rate.retryAfterSeconds,
        },
        {
          status: 429,
          headers: {
            ...NO_STORE_HEADERS,
            'Retry-After': String(rate.retryAfterSeconds),
          },
        }
      );
    }

    // 4. Parse request payload safely (never log raw body or passwords)
    const rawBody = await req.json().catch(() => null);
    const parsed = passwordChangeBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, errorCode: 'INVALID_CREDENTIALS' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    // 5. Verify current password, validate policy, save new scrypt hash, bump session_version
    const result = await changeAdminPassword(parsed.data);

    if (!result.ok) {
      const headers: Record<string, string> = { ...NO_STORE_HEADERS };
      if (result.retryAfterSeconds) {
        headers['Retry-After'] = String(result.retryAfterSeconds);
      }
      return NextResponse.json(
        {
          ok: false,
          errorCode: result.errorCode,
          ...(result.retryAfterSeconds
            ? { retryAfterSeconds: result.retryAfterSeconds }
            : {}),
        },
        { status: result.status, headers }
      );
    }

    // 6. Keep current session valid by re-issuing JWT cookie with incremented session_version
    const response = NextResponse.json(
      {
        ok: true,
        passwordChangedAt: result.passwordChangedAt.toISOString(),
        sessionVersion: result.sessionVersion,
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );

    await issueAdminSessionCookie(response, {
      id: result.adminId,
      username: result.username,
      sessionVersion: result.sessionVersion,
    });

    return response;
  } catch {
    // Never log passwords or raw request bodies
    return NextResponse.json(
      { ok: false, errorCode: 'DEFAULT' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
