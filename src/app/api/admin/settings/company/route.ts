import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import {
  createRateLimiter,
  getRequestClientKey,
  verifyAdminCsrf,
} from '@/lib/admin-security';
import {
  getCompanySettingsAuditLogs,
  getLiveCompanySettings,
  saveCompanySettings,
} from '@/lib/company-settings';
import { getUnresolvedLegalTodos } from '@/config/legal';
import type { CompanySettingsInput } from '@/lib/company-settings-validation';

export const dynamic = 'force-dynamic';

const companySettingsRateLimiter = createRateLimiter({
  maxRequests: 20,
  windowMs: 10 * 60 * 1000, // 20 updates per 10 minutes
});

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, private',
};

export async function GET() {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json(
        { ok: false, errorCode: 'UNAUTHORIZED' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const [settings, auditLogs] = await Promise.all([
      getLiveCompanySettings(),
      getCompanySettingsAuditLogs(20),
    ]);

    return NextResponse.json(
      {
        ok: true,
        settings,
        auditLogs,
        unresolvedLegalTodos: getUnresolvedLegalTodos(settings),
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { ok: false, errorCode: 'DEFAULT' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    // 1. Verify active admin session
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json(
        { ok: false, errorCode: 'UNAUTHORIZED' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    // 2. Verify same-origin CSRF / Origin protection
    const csrf = verifyAdminCsrf(req);
    if (!csrf.valid) {
      return NextResponse.json(
        { ok: false, errorCode: 'CSRF_REJECTED' },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    // 3. Sliding-window rate limit per admin/IP
    const rateKey = getRequestClientKey(req, session.user?.id || 'admin');
    const rate = companySettingsRateLimiter.check(rateKey);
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

    // 4. Parse JSON safely
    const rawBody = await req.json().catch(() => null);
    if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
      return NextResponse.json(
        { ok: false, errorCode: 'INVALID_BODY' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const actor = session.user?.name || session.user?.id || 'admin';
    const result = await saveCompanySettings(
      rawBody as CompanySettingsInput,
      actor
    );

    if (!result.ok) {
      return NextResponse.json(
        {
          ok: false,
          errorCode: result.errorCode,
          ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
        },
        { status: result.status, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        settings: result.settings,
        changedFields: result.changedFields,
        legalChanged: result.legalChanged,
        policyVersion: result.policyVersion,
        auditLogs: result.auditLogs,
        unresolvedLegalTodos: getUnresolvedLegalTodos(result.settings),
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { ok: false, errorCode: 'DEFAULT' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
