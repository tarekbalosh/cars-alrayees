import type { NextRequest } from 'next/server';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

export interface SlidingWindowRateLimiter {
  check: (key: string, now?: number) => RateLimitResult;
  reset: () => void;
}

/**
 * In-memory sliding-window rate limiter for admin endpoints.
 */
export function createRateLimiter({
  maxRequests,
  windowMs,
}: {
  maxRequests: number;
  windowMs: number;
}): SlidingWindowRateLimiter {
  const buckets = new Map<string, number[]>();

  return {
    check(key: string, now = Date.now()): RateLimitResult {
      const cutoff = now - windowMs;
      const existing = buckets.get(key) ?? [];
      const active = existing.filter((ts) => ts > cutoff);

      if (active.length >= maxRequests) {
        const oldest = active[0] ?? now;
        const resetAt = oldest + windowMs;
        const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - now) / 1000));
        buckets.set(key, active);
        return {
          allowed: false,
          remaining: 0,
          resetAt,
          retryAfterSeconds,
        };
      }

      active.push(now);
      buckets.set(key, active);

      // Periodic cleanup to keep memory bounded
      if (buckets.size > 1000) {
        for (const [k, timestamps] of buckets.entries()) {
          if (timestamps.every((ts) => ts <= cutoff)) {
            buckets.delete(k);
          }
        }
      }

      return {
        allowed: true,
        remaining: Math.max(0, maxRequests - active.length),
        resetAt: now + windowMs,
        retryAfterSeconds: 0,
      };
    },
    reset() {
      buckets.clear();
    },
  };
}

/**
 * Extracts a stable client identifier from request headers for rate limiting.
 */
export function getRequestClientKey(
  request: Pick<NextRequest, 'headers'>,
  userId = 'admin'
): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const realIp = request.headers.get('x-real-ip');
  const ip = forwarded?.split(',')[0]?.trim() || realIp?.trim() || 'local';
  return `${userId}:${ip}`;
}

/**
 * Verifies same-origin CSRF protection for state-changing admin API endpoints.
 * Checks Sec-Fetch-Site, Origin, and Referer against the request host.
 */
export function verifyAdminCsrf(request: Pick<NextRequest, 'headers' | 'url'>): {
  valid: boolean;
  reason?: string;
} {
  const secFetchSite = request.headers.get('sec-fetch-site');
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    return { valid: false, reason: 'CROSS_SITE_REQUEST' };
  }

  let expectedOrigin: string | null = null;
  const host =
    request.headers.get('x-forwarded-host') || request.headers.get('host');
  const proto = request.headers.get('x-forwarded-proto');

  if (host) {
    try {
      const urlProto = new URL(request.url).protocol.replace(':', '');
      expectedOrigin = `${proto || urlProto}://${host}`.toLowerCase();
    } catch {
      expectedOrigin = null;
    }
  } else {
    try {
      expectedOrigin = new URL(request.url).origin.toLowerCase();
    } catch {
      expectedOrigin = null;
    }
  }

  const origin = request.headers.get('origin');
  if (origin) {
    try {
      const normalizedOrigin = new URL(origin).origin.toLowerCase();
      if (expectedOrigin && normalizedOrigin !== expectedOrigin) {
        return { valid: false, reason: 'ORIGIN_MISMATCH' };
      }
      return { valid: true };
    } catch {
      return { valid: false, reason: 'INVALID_ORIGIN' };
    }
  }

  const referer = request.headers.get('referer');
  if (referer) {
    try {
      const refererOrigin = new URL(referer).origin.toLowerCase();
      if (expectedOrigin && refererOrigin !== expectedOrigin) {
        return { valid: false, reason: 'REFERER_MISMATCH' };
      }
      return { valid: true };
    } catch {
      return { valid: false, reason: 'INVALID_REFERER' };
    }
  }

  // Same-origin browser requests using fetch always send Origin or Sec-Fetch-Site;
  // allow direct server-side / unit-test calls without cross-site headers.
  return { valid: true };
}
