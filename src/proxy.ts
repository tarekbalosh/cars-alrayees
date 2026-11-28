import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { match } from '@formatjs/intl-localematcher';
import Negotiator from 'negotiator';
import { getToken } from 'next-auth/jwt';
import { locales, defaultLocale, isValidLocale } from '@/i18n/config';

const ADMIN_SESSION_COOKIE_NAME = 'next-auth.session-token';

function getLocaleFromRequest(request: NextRequest): string {
  const headers: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    headers[key] = value;
  });

  const languages = new Negotiator({ headers }).languages();
  try {
    return match(languages, [...locales], defaultLocale);
  } catch {
    return defaultLocale;
  }
}

function getPathnameLocale(pathname: string): string | null {
  const firstSegment = pathname.split('/')[1];
  if (firstSegment && isValidLocale(firstSegment)) {
    return firstSegment;
  }
  return null;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip internal paths, API routes, and static files
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  const pathnameLocale = getPathnameLocale(pathname);
  const resolvedLocale = pathnameLocale ?? getLocaleFromRequest(request);

  // Normalize path without locale prefix for accurate route matching
  const pathWithoutLocale = pathnameLocale
    ? pathname.slice(pathnameLocale.length + 1) || '/'
    : pathname;

  const isAdminRoute =
    pathWithoutLocale === '/admin' || pathWithoutLocale.startsWith('/admin/');
  const isLoginRoute =
    pathWithoutLocale === '/admin/login' ||
    pathWithoutLocale.startsWith('/admin/login/');

  if (isAdminRoute) {
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
      cookieName: ADMIN_SESSION_COOKIE_NAME,
    });
    const isAuthenticatedAdmin = Boolean(token && token.role === 'ADMIN');

    if (!isAuthenticatedAdmin && !isLoginRoute) {
      const loginUrl = new URL(`/${resolvedLocale}/admin/login`, request.url);
      if (pathnameLocale && pathWithoutLocale !== '/admin') {
        loginUrl.searchParams.set('callbackUrl', pathname);
      }
      return NextResponse.redirect(loginUrl);
    }
    // Note: Redirecting already-authenticated admins away from /admin/login
    // is handled server-side in AdminLoginPage via getAdminSession() so that
    // sessions invalidated by session_version never enter a redirect loop.
  }

  if (pathnameLocale) {
    return NextResponse.next();
  }

  // Redirect if there is no supported locale in the pathname
  const redirectUrl = request.nextUrl.clone();
  redirectUrl.pathname = `/${resolvedLocale}${pathname === '/' ? '' : pathname}`;
  return NextResponse.redirect(redirectUrl);
}

export const config = {
  matcher: ['/((?!_next|api|.*\\..*).*)'],
};
