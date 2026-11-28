import NextAuth, { getServerSession } from 'next-auth';
import type { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { encode } from 'next-auth/jwt';
import type { NextResponse } from 'next/server';
import { DefaultSession } from 'next-auth';
import {
  ADMIN_LOCKOUT_WINDOW_MS,
  ADMIN_MAX_FAILED_ATTEMPTS,
  authenticateAdminLogin,
  getActiveAdminSessionVersion,
} from '@/lib/admin-credentials';
import { createRateLimiter } from '@/lib/admin-security';

declare module 'next-auth' {
  interface Session {
    user: {
      id?: string;
      role?: string;
      sessionVersion?: number;
    } & DefaultSession['user'];
  }
}

export const ADMIN_SESSION_COOKIE_NAME = 'next-auth.session-token';
export const ADMIN_SESSION_MAX_AGE = 24 * 60 * 60; // 24 hours

// Secondary IP-based sliding-window limiter alongside DB-backed lockout
const loginIpRateLimiter = createRateLimiter({
  maxRequests: ADMIN_MAX_FAILED_ATTEMPTS * 2,
  windowMs: ADMIN_LOCKOUT_WINDOW_MS,
});

export function getAdminSessionCookieOptions(maxAge = ADMIN_SESSION_MAX_AGE) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge,
  };
}

export async function issueAdminSessionCookie(
  response: NextResponse,
  payload: { id: string; username?: string; sessionVersion: number }
): Promise<void> {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) {
    throw new Error('SERVER_CONFIG_ERROR');
  }

  const encoded = await encode({
    secret,
    maxAge: ADMIN_SESSION_MAX_AGE,
    token: {
      sub: payload.id,
      name: payload.username || 'Admin',
      role: 'ADMIN',
      sessionVersion: payload.sessionVersion,
    },
  });

  response.cookies.set(
    ADMIN_SESSION_COOKIE_NAME,
    encoded,
    getAdminSessionCookieOptions(ADMIN_SESSION_MAX_AGE)
  );
}

export function clearAdminSessionCookie(response: NextResponse): void {
  response.cookies.set(
    ADMIN_SESSION_COOKIE_NAME,
    '',
    getAdminSessionCookieOptions(0)
  );
}

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  providers: [
    CredentialsProvider({
      name: 'Admin Login',
      credentials: {
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials, req) {
        if (!credentials?.password) {
          throw new Error('PASSWORD_REQUIRED');
        }

        const forwarded = req?.headers?.['x-forwarded-for'];
        const ip = Array.isArray(forwarded)
          ? forwarded[0]
          : typeof forwarded === 'string'
            ? forwarded.split(',')[0].trim()
            : 'unknown';

        const ipRate = loginIpRateLimiter.check(`login:${ip}`);
        if (!ipRate.allowed) {
          throw new Error('TOO_MANY_ATTEMPTS');
        }

        const admin = await authenticateAdminLogin(credentials.password);

        return {
          id: admin.id,
          name: admin.username,
          role: 'ADMIN',
          sessionVersion: admin.sessionVersion,
        };
      },
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: ADMIN_SESSION_MAX_AGE,
  },
  cookies: {
    sessionToken: {
      name: ADMIN_SESSION_COOKIE_NAME,
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
      },
    },
  },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        const adminUser = user as {
          id?: string;
          role?: string;
          sessionVersion?: number;
        };
        token.role = adminUser.role;
        token.sessionVersion = adminUser.sessionVersion ?? 1;
        if (adminUser.id) {
          token.sub = adminUser.id;
        }
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = typeof token.sub === 'string' ? token.sub : 'admin';
        session.user.role = token.role as string;
        session.user.sessionVersion =
          typeof token.sessionVersion === 'number' ? token.sessionVersion : 0;
      }
      return session;
    },
  },
  pages: {
    signIn: '/en/admin/login',
  },
};

export async function getAdminSession() {
  let session;
  try {
    session = await getServerSession(authOptions);
  } catch {
    return null;
  }
  if (!session || session.user?.role !== 'ADMIN') {
    return null;
  }

  const tokenVersion = session.user.sessionVersion;
  if (typeof tokenVersion !== 'number' || tokenVersion < 1) {
    return null;
  }

  const activeVersion = await getActiveAdminSessionVersion();
  if (activeVersion === null || tokenVersion !== activeVersion) {
    return null;
  }

  return session;
}

export async function requireAdminSession() {
  const session = await getAdminSession();
  if (!session) {
    throw new Error('Unauthorized');
  }
  return session;
}

export default NextAuth(authOptions);
