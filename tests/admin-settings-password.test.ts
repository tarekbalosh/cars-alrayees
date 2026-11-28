import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import { NextRequest } from 'next/server';
import type { AdminCredential } from '@prisma/client';
import {
  evaluatePasswordStrength,
  generateStrongPassword,
  validatePasswordChangeInput,
} from '../src/lib/password-policy';
import {
  hashAdminPassword,
  isLegacyBcryptHash,
  verifyAdminPassword,
} from '../src/lib/admin-password';
import {
  ADMIN_LOCKOUT_WINDOW_MS,
  ADMIN_MAX_FAILED_ATTEMPTS,
  authenticateAdminLogin,
  changeAdminPassword,
  ensureAdminCredential,
  invalidateAllAdminSessions,
  type AdminCredentialDbClient,
} from '../src/lib/admin-credentials';
import { createRateLimiter, verifyAdminCsrf } from '../src/lib/admin-security';
import { POST as postChangePassword } from '../src/app/api/admin/settings/password/route';
import { POST as postLogoutAll } from '../src/app/api/admin/settings/logout-all/route';

function createMockAdminDb(initial?: Partial<AdminCredential>) {
  let row: AdminCredential | null = initial
    ? {
        id: initial.id ?? 'admin-1',
        username: initial.username ?? 'admin',
        passwordHash: initial.passwordHash ?? '',
        passwordChangedAt: initial.passwordChangedAt ?? null,
        failedAttempts: initial.failedAttempts ?? 0,
        lockedUntil: initial.lockedUntil ?? null,
        sessionVersion: initial.sessionVersion ?? 1,
        createdAt: initial.createdAt ?? new Date('2026-01-01T00:00:00Z'),
        updatedAt: initial.updatedAt ?? new Date('2026-01-01T00:00:00Z'),
      }
    : null;

  const db = {
    adminCredential: {
      async findUnique({ where }: { where: { username?: string; id?: string } }) {
        if (!row) return null;
        if (where.username && row.username !== where.username) return null;
        if (where.id && row.id !== where.id) return null;
        return { ...row };
      },
      async upsert({
        create,
      }: {
        where: { username: string };
        update: Record<string, unknown>;
        create: {
          username: string;
          passwordHash: string;
          sessionVersion?: number;
          failedAttempts?: number;
        };
      }) {
        if (!row) {
          row = {
            id: 'admin-seeded',
            username: create.username,
            passwordHash: create.passwordHash,
            passwordChangedAt: null,
            failedAttempts: create.failedAttempts ?? 0,
            lockedUntil: null,
            sessionVersion: create.sessionVersion ?? 1,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
        }
        return { ...row };
      },
      async update({
        data,
      }: {
        where: { id: string };
        data: Record<string, unknown>;
      }) {
        if (!row) throw new Error('Not found');
        const next: AdminCredential = { ...row };
        if (typeof data.passwordHash === 'string') {
          next.passwordHash = data.passwordHash;
        }
        if ('passwordChangedAt' in data) {
          next.passwordChangedAt = data.passwordChangedAt as Date | null;
        }
        if (typeof data.failedAttempts === 'number') {
          next.failedAttempts = data.failedAttempts;
        }
        if ('lockedUntil' in data) {
          next.lockedUntil = data.lockedUntil as Date | null;
        }
        if (
          data.sessionVersion &&
          typeof data.sessionVersion === 'object' &&
          'increment' in data.sessionVersion
        ) {
          next.sessionVersion += Number(
            (data.sessionVersion as { increment: number }).increment
          );
        } else if (typeof data.sessionVersion === 'number') {
          next.sessionVersion = data.sessionVersion;
        }
        next.updatedAt = new Date();
        row = next;
        return { ...row };
      },
    },
    getRow: () => (row ? { ...row } : null),
  };

  return db as unknown as AdminCredentialDbClient & {
    getRow: () => AdminCredential | null;
  };
}

describe('Password policy & strong generator', () => {
  it('generates >= 16-char cryptographically random passwords with full character mix', () => {
    const p1 = generateStrongPassword();
    const p2 = generateStrongPassword();
    assert.ok(p1.length >= 16);
    assert.notEqual(p1, p2);
    assert.match(p1, /[a-z]/);
    assert.match(p1, /[A-Z]/);
    assert.match(p1, /\d/);
    assert.match(p1, /[^A-Za-z0-9]/);
    assert.equal(evaluatePasswordStrength(p1).level, 'strong');
  });

  it('enforces length >= 4, non-equal to current, and confirmation match while allowing 4-digit PINs', () => {
    assert.equal(
      validatePasswordChangeInput({
        currentPassword: '0000',
        newPassword: '123',
        confirmPassword: '123',
      }).errorCode,
      'TOO_SHORT'
    );

    assert.equal(
      validatePasswordChangeInput({
        currentPassword: '0000',
        newPassword: '0000',
        confirmPassword: '0000',
      }).errorCode,
      'SAME_AS_CURRENT'
    );

    assert.equal(
      validatePasswordChangeInput({
        currentPassword: '0000',
        newPassword: '4829',
        confirmPassword: '4820',
      }).errorCode,
      'CONFIRM_MISMATCH'
    );

    const validPin = validatePasswordChangeInput({
      currentPassword: '0000',
      newPassword: '4829',
      confirmPassword: '4829',
    });
    assert.equal(validPin.valid, true);

    const validStrong = validatePasswordChangeInput({
      currentPassword: '0000',
      newPassword: 'Kq9!mZ4#vR8@xT2$',
      confirmPassword: 'Kq9!mZ4#vR8@xT2$',
    });
    assert.equal(validStrong.valid, true);
  });
});

describe('Admin password hashing (scrypt + legacy bcrypt migration)', () => {
  it('hashes with scrypt and unique random salts and verifies safely', async () => {
    const pwd = 'Kq9!mZ4#vR8@xT2$';
    const hash1 = await hashAdminPassword(pwd);
    const hash2 = await hashAdminPassword(pwd);

    assert.ok(hash1.startsWith('scrypt$'));
    assert.notEqual(hash1, hash2);
    assert.equal(await verifyAdminPassword(pwd, hash1), true);
    assert.equal(await verifyAdminPassword('WrongPassword!99', hash1), false);
    assert.equal(isLegacyBcryptHash(hash1), false);
  });

  it('verifies legacy bcrypt hashes seamlessly for first-boot migration', async () => {
    const legacyPwd = 'LegacyInit#2026!';
    const legacyHash = await bcrypt.hash(legacyPwd, 10);

    assert.equal(isLegacyBcryptHash(legacyHash), true);
    assert.equal(await verifyAdminPassword(legacyPwd, legacyHash), true);
    assert.equal(await verifyAdminPassword('Wrong!12345678', legacyHash), false);
  });
});

describe('DB-backed admin credentials, password rotation, lockout & session invalidation', () => {
  it('seeds from ADMIN_PASSWORD_HASH when table is empty and then treats DB as sole source', async () => {
    const initialPwd = 'InitialEnv!9876';
    const envHash = await bcrypt.hash(initialPwd, 10);
    const db = createMockAdminDb();

    const seeded = await ensureAdminCredential(db, envHash);
    assert.equal(seeded.passwordHash, envHash);
    assert.equal(seeded.sessionVersion, 1);

    // Subsequent calls ignore fallback env hash and use DB row
    const second = await ensureAdminCredential(db, 'different-env-hash');
    assert.equal(second.passwordHash, envHash);
  });

  it('rejects wrong current password, enforces lockout after 5 failures, and hides details', async () => {
    const initialPwd = 'CurrentStrong#2026';
    const initialHash = await hashAdminPassword(initialPwd);
    const db = createMockAdminDb({ passwordHash: initialHash });
    const baseNow = Date.parse('2026-11-28T10:00:00Z');

    for (let i = 1; i < ADMIN_MAX_FAILED_ATTEMPTS; i++) {
      const res = await changeAdminPassword(
        {
          currentPassword: 'WrongCurrent#2026',
          newPassword: 'Kq9!mZ4#vR8@xT2$',
          confirmPassword: 'Kq9!mZ4#vR8@xT2$',
        },
        db,
        baseNow + i * 1000
      );
      assert.equal(res.ok, false);
      if (!res.ok) {
        assert.equal(res.status, 400);
        assert.equal(res.errorCode, 'INVALID_CREDENTIALS');
        assert.equal(JSON.stringify(res).includes(initialPwd), false);
      }
    }

    // 5th failed attempt triggers temporary lockout
    const lockedRes = await changeAdminPassword(
      {
        currentPassword: 'WrongCurrent#2026',
        newPassword: 'Kq9!mZ4#vR8@xT2$',
        confirmPassword: 'Kq9!mZ4#vR8@xT2$',
      },
      db,
      baseNow + 5000
    );
    assert.equal(lockedRes.ok, false);
    if (!lockedRes.ok) {
      assert.equal(lockedRes.status, 429);
      assert.equal(lockedRes.errorCode, 'RATE_LIMITED');
    }

    // Even the correct password is blocked while locked
    const duringLock = await changeAdminPassword(
      {
        currentPassword: initialPwd,
        newPassword: 'Kq9!mZ4#vR8@xT2$',
        confirmPassword: 'Kq9!mZ4#vR8@xT2$',
      },
      db,
      baseNow + 60_000
    );
    assert.equal(duringLock.ok, false);
    if (!duringLock.ok) {
      assert.equal(duringLock.status, 429);
      assert.equal(duringLock.errorCode, 'RATE_LIMITED');
    }

    // After lockout window expires, valid password change succeeds
    const afterLock = await changeAdminPassword(
      {
        currentPassword: initialPwd,
        newPassword: 'Kq9!mZ4#vR8@xT2$',
        confirmPassword: 'Kq9!mZ4#vR8@xT2$',
      },
      db,
      baseNow + ADMIN_LOCKOUT_WINDOW_MS + 10_000
    );
    assert.equal(afterLock.ok, true);
  });

  it('updates hash, invalidates old sessions via sessionVersion, allows new login & rejects old login', async () => {
    const oldPwd = 'LegacyInit#2026!';
    const newPwd = generateStrongPassword(18);
    const oldHash = await bcrypt.hash(oldPwd, 10);
    const db = createMockAdminDb({ passwordHash: oldHash, sessionVersion: 1 });

    // Login before rotation gets sessionVersion 1
    const sessionBefore = await authenticateAdminLogin(oldPwd, db);
    assert.equal(sessionBefore.sessionVersion, 1);

    // Change password
    const changeRes = await changeAdminPassword(
      {
        currentPassword: oldPwd,
        newPassword: newPwd,
        confirmPassword: newPwd,
      },
      db
    );
    assert.equal(changeRes.ok, true);
    if (changeRes.ok) {
      assert.equal(changeRes.sessionVersion, 2);
      // Old session version (1) is now strictly invalidated against active version (2)
      assert.notEqual(sessionBefore.sessionVersion, changeRes.sessionVersion);
      // Response payload never exposes plaintext passwords or hashes
      const serialized = JSON.stringify(changeRes);
      assert.equal(serialized.includes(oldPwd), false);
      assert.equal(serialized.includes(newPwd), false);
      assert.equal(serialized.includes('scrypt$'), false);
    }

    const storedRow = db.getRow();
    assert.ok(storedRow?.passwordHash.startsWith('scrypt$'));
    assert.ok(storedRow?.passwordChangedAt instanceof Date);

    // Old password login fails
    await assert.rejects(
      () => authenticateAdminLogin(oldPwd, db),
      /INVALID_PASSWORD/
    );

    // New password login succeeds with updated sessionVersion
    const sessionAfter = await authenticateAdminLogin(newPwd, db);
    assert.equal(sessionAfter.sessionVersion, 2);

    // Sign out all devices bumps sessionVersion again
    const invalidated = await invalidateAllAdminSessions(db);
    assert.equal(invalidated.sessionVersion, 3);
    assert.notEqual(sessionAfter.sessionVersion, invalidated.sessionVersion);
  });
});

describe('Admin settings API security (401 without session, CSRF, rate limit)', () => {
  it('returns 401 UNAUTHORIZED when calling password or logout-all routes without an admin session', async () => {
    const pwdReq = new NextRequest(
      'http://localhost:3000/api/admin/settings/password',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          currentPassword: 'AnyPassword!1234',
          newPassword: 'Kq9!mZ4#vR8@xT2$',
          confirmPassword: 'Kq9!mZ4#vR8@xT2$',
        }),
      }
    );

    const pwdRes = await postChangePassword(pwdReq);
    assert.equal(pwdRes.status, 401);
    const pwdBody = await pwdRes.text();
    assert.equal(pwdBody.includes('AnyPassword!1234'), false);
    assert.equal(pwdBody.includes('Kq9!mZ4#vR8@xT2$'), false);
    assert.match(pwdRes.headers.get('cache-control') ?? '', /no-store/i);

    const logoutReq = new NextRequest(
      'http://localhost:3000/api/admin/settings/logout-all',
      {
        method: 'POST',
        headers: { origin: 'http://localhost:3000' },
      }
    );
    const logoutRes = await postLogoutAll(logoutReq);
    assert.equal(logoutRes.status, 401);
  });

  it('rejects cross-site CSRF origins and enforces sliding-window rate limits', () => {
    const badOriginReq = new NextRequest(
      'http://localhost:3000/api/admin/settings/password',
      {
        method: 'POST',
        headers: {
          host: 'localhost:3000',
          origin: 'https://evil.example',
          'sec-fetch-site': 'cross-site',
        },
      }
    );
    assert.equal(verifyAdminCsrf(badOriginReq).valid, false);

    const limiter = createRateLimiter({ maxRequests: 5, windowMs: 15 * 60_000 });
    const now = 1_700_000_000_000;
    for (let i = 0; i < 5; i++) {
      assert.equal(limiter.check('admin:1.2.3.4', now + i * 1000).allowed, true);
    }
    const blocked = limiter.check('admin:1.2.3.4', now + 6000);
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSeconds > 0);
  });
});
