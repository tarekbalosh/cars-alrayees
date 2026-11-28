import { NextRequest, NextResponse } from 'next/server';
import { clearAdminSessionCookie, getAdminSession } from '@/lib/auth';
import { invalidateAllAdminSessions } from '@/lib/admin-credentials';
import { verifyAdminCsrf } from '@/lib/admin-security';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, private',
};

export async function POST(req: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json(
        { ok: false, errorCode: 'UNAUTHORIZED' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const csrf = verifyAdminCsrf(req);
    if (!csrf.valid) {
      return NextResponse.json(
        { ok: false, errorCode: 'CSRF_REJECTED' },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    await invalidateAllAdminSessions();

    const response = NextResponse.json(
      { ok: true },
      { status: 200, headers: NO_STORE_HEADERS }
    );
    clearAdminSessionCookie(response);
    return response;
  } catch {
    return NextResponse.json(
      { ok: false, errorCode: 'DEFAULT' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
