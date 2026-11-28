import type { AdminCredential } from '@prisma/client';
import prisma from '@/infrastructure/database/prisma';
import {
  hashAdminPassword,
  verifyAdminPassword,
} from '@/lib/admin-password';
import {
  validatePasswordChangeInput,
  type PasswordValidationErrorCode,
} from '@/lib/password-policy';

export const DEFAULT_ADMIN_USERNAME = 'admin';
export const ADMIN_MAX_FAILED_ATTEMPTS = 5;
export const ADMIN_LOCKOUT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

export interface AdminCredentialDbClient {
  adminCredential: Pick<
    typeof prisma.adminCredential,
    'findUnique' | 'upsert' | 'update'
  >;
}

export interface AdminCredentialSummary {
  id: string;
  username: string;
  passwordChangedAt: Date | null;
  sessionVersion: number;
  updatedAt: Date;
}

export type PasswordChangeResult =
  | {
      ok: true;
      adminId: string;
      username: string;
      sessionVersion: number;
      passwordChangedAt: Date;
    }
  | {
      ok: false;
      status: number;
      errorCode:
        | PasswordValidationErrorCode
        | 'INVALID_CREDENTIALS'
        | 'RATE_LIMITED'
        | 'SERVER_CONFIG_ERROR';
      retryAfterSeconds?: number;
    };

/**
 * Ensures the primary admin credential record exists in `admin_credentials`.
 * On first run when the table is empty, seeds the row from `process.env.ADMIN_PASSWORD_HASH`.
 * Once present, the database row is always the single source of truth.
 */
export async function ensureAdminCredential(
  db: AdminCredentialDbClient = prisma,
  fallbackEnvHash = process.env.ADMIN_PASSWORD_HASH
): Promise<AdminCredential> {
  const existing = await db.adminCredential.findUnique({
    where: { username: DEFAULT_ADMIN_USERNAME },
  });

  if (existing) {
    return existing;
  }

  const seedHash = fallbackEnvHash?.trim();
  if (!seedHash) {
    throw new Error('SERVER_CONFIG_ERROR');
  }

  return db.adminCredential.upsert({
    where: { username: DEFAULT_ADMIN_USERNAME },
    update: {},
    create: {
      username: DEFAULT_ADMIN_USERNAME,
      passwordHash: seedHash,
      sessionVersion: 1,
      failedAttempts: 0,
    },
  });
}

export async function getAdminCredentialSummary(
  db: AdminCredentialDbClient = prisma
): Promise<AdminCredentialSummary> {
  const cred = await ensureAdminCredential(db);
  return {
    id: cred.id,
    username: cred.username,
    passwordChangedAt: cred.passwordChangedAt,
    sessionVersion: cred.sessionVersion,
    updatedAt: cred.updatedAt,
  };
}

export async function getActiveAdminSessionVersion(
  db: AdminCredentialDbClient = prisma
): Promise<number | null> {
  try {
    const cred = await ensureAdminCredential(db);
    return cred.sessionVersion;
  } catch {
    return null;
  }
}

/**
 * Verifies admin login credentials against `admin_credentials` with DB-backed
 * failed attempt tracking and temporary lockout.
 */
export async function authenticateAdminLogin(
  password: string,
  db: AdminCredentialDbClient = prisma,
  now = Date.now()
): Promise<{ id: string; username: string; sessionVersion: number }> {
  if (!password) {
    throw new Error('PASSWORD_REQUIRED');
  }

  const cred = await ensureAdminCredential(db);

  if (cred.lockedUntil && cred.lockedUntil.getTime() > now) {
    throw new Error('TOO_MANY_ATTEMPTS');
  }

  const isValid = await verifyAdminPassword(password, cred.passwordHash);

  if (!isValid) {
    const isPreviousLockExpired =
      cred.lockedUntil !== null && cred.lockedUntil.getTime() <= now;
    const baseCount = isPreviousLockExpired ? 0 : cred.failedAttempts;
    const nextFailedAttempts = baseCount + 1;
    const shouldLock = nextFailedAttempts >= ADMIN_MAX_FAILED_ATTEMPTS;

    await db.adminCredential.update({
      where: { id: cred.id },
      data: {
        failedAttempts: nextFailedAttempts,
        lockedUntil: shouldLock
          ? new Date(now + ADMIN_LOCKOUT_WINDOW_MS)
          : null,
      },
    });

    throw new Error(shouldLock ? 'TOO_MANY_ATTEMPTS' : 'INVALID_PASSWORD');
  }

  if (cred.failedAttempts > 0 || cred.lockedUntil !== null) {
    await db.adminCredential.update({
      where: { id: cred.id },
      data: {
        failedAttempts: 0,
        lockedUntil: null,
      },
    });
  }

  return {
    id: cred.id,
    username: cred.username,
    sessionVersion: cred.sessionVersion,
  };
}

/**
 * Changes the admin password after validating policy rules, lockout state,
 * and current password hash. Atomically saves the new scrypt hash and increments
 * `session_version` to invalidate all other sessions.
 */
export async function changeAdminPassword(
  input: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  },
  db: AdminCredentialDbClient = prisma,
  now = Date.now()
): Promise<PasswordChangeResult> {
  const validation = validatePasswordChangeInput(input);
  if (!validation.valid) {
    return {
      ok: false,
      status: 400,
      errorCode: validation.errorCode ?? 'NEW_REQUIRED',
    };
  }

  let cred: AdminCredential;
  try {
    cred = await ensureAdminCredential(db);
  } catch {
    return {
      ok: false,
      status: 500,
      errorCode: 'SERVER_CONFIG_ERROR',
    };
  }

  if (cred.lockedUntil && cred.lockedUntil.getTime() > now) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((cred.lockedUntil.getTime() - now) / 1000)
    );
    return {
      ok: false,
      status: 429,
      errorCode: 'RATE_LIMITED',
      retryAfterSeconds,
    };
  }

  const isCurrentValid = await verifyAdminPassword(
    input.currentPassword,
    cred.passwordHash
  );

  if (!isCurrentValid) {
    const isPreviousLockExpired =
      cred.lockedUntil !== null && cred.lockedUntil.getTime() <= now;
    const baseCount = isPreviousLockExpired ? 0 : cred.failedAttempts;
    const nextFailedAttempts = baseCount + 1;
    const shouldLock = nextFailedAttempts >= ADMIN_MAX_FAILED_ATTEMPTS;

    await db.adminCredential.update({
      where: { id: cred.id },
      data: {
        failedAttempts: nextFailedAttempts,
        lockedUntil: shouldLock
          ? new Date(now + ADMIN_LOCKOUT_WINDOW_MS)
          : null,
      },
    });

    if (shouldLock) {
      return {
        ok: false,
        status: 429,
        errorCode: 'RATE_LIMITED',
        retryAfterSeconds: Math.ceil(ADMIN_LOCKOUT_WINDOW_MS / 1000),
      };
    }

    return {
      ok: false,
      status: 400,
      errorCode: 'INVALID_CREDENTIALS',
    };
  }

  // Extra server-side safeguard: ensure new password does not match stored hash
  const isSameAsStored = await verifyAdminPassword(
    input.newPassword,
    cred.passwordHash
  );
  if (isSameAsStored) {
    return {
      ok: false,
      status: 400,
      errorCode: 'SAME_AS_CURRENT',
    };
  }

  const newHash = await hashAdminPassword(input.newPassword);
  const changedAt = new Date(now);

  const updated = await db.adminCredential.update({
    where: { id: cred.id },
    data: {
      passwordHash: newHash,
      passwordChangedAt: changedAt,
      failedAttempts: 0,
      lockedUntil: null,
      sessionVersion: { increment: 1 },
    },
  });

  return {
    ok: true,
    adminId: updated.id,
    username: updated.username,
    sessionVersion: updated.sessionVersion,
    passwordChangedAt: updated.passwordChangedAt ?? changedAt,
  };
}

/**
 * Increments `session_version` to immediately invalidate all active admin sessions
 * across all devices and browsers.
 */
export async function invalidateAllAdminSessions(
  db: AdminCredentialDbClient = prisma
): Promise<{ sessionVersion: number }> {
  const cred = await ensureAdminCredential(db);
  const updated = await db.adminCredential.update({
    where: { id: cred.id },
    data: {
      sessionVersion: { increment: 1 },
    },
  });

  return { sessionVersion: updated.sessionVersion };
}
