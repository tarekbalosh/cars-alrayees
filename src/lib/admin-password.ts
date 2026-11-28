import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcrypt';

const SCRYPT_PREFIX = 'scrypt';
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 64;
const SCRYPT_SALT_BYTES = 16;

function deriveScryptKey(
  password: string,
  salt: Buffer,
  keylen: number,
  options: { N: number; r: number; p: number; maxmem?: number }
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keylen, options, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

/**
 * Hashes a password with Node's built-in `crypto.scrypt` and a 16-byte random salt.
 * Stored format: `scrypt$N=16384$r=8$p=1$<saltHex>$<hashHex>`
 */
export async function hashAdminPassword(password: string): Promise<string> {
  const salt = randomBytes(SCRYPT_SALT_BYTES);
  const derivedKey = await deriveScryptKey(password, salt, SCRYPT_KEYLEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: 64 * 1024 * 1024,
  });

  return [
    SCRYPT_PREFIX,
    `N=${SCRYPT_N}`,
    `r=${SCRYPT_R}`,
    `p=${SCRYPT_P}`,
    salt.toString('hex'),
    derivedKey.toString('hex'),
  ].join('$');
}

function isBcryptHash(hash: string): boolean {
  return /^\$2[aby]\$\d{2}\$.{53}$/.test(hash);
}

/**
 * Verifies a password against either our `scrypt$...` format (with `timingSafeEqual`)
 * or a legacy bcrypt hash (for seamless first-boot seeding from `ADMIN_PASSWORD_HASH`).
 */
export async function verifyAdminPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  if (!password || !storedHash) {
    return false;
  }

  if (storedHash.startsWith(`${SCRYPT_PREFIX}$`)) {
    const parts = storedHash.split('$');
    if (parts.length !== 6) return false;

    const [, nPart, rPart, pPart, saltHex, hashHex] = parts;
    const N = Number(nPart?.replace(/^N=/, ''));
    const r = Number(rPart?.replace(/^r=/, ''));
    const p = Number(pPart?.replace(/^p=/, ''));

    if (
      !Number.isInteger(N) ||
      !Number.isInteger(r) ||
      !Number.isInteger(p) ||
      N < 1024 ||
      N > 131072 ||
      r < 1 ||
      p < 1 ||
      !saltHex ||
      !hashHex
    ) {
      return false;
    }

    const salt = Buffer.from(saltHex, 'hex');
    const expected = Buffer.from(hashHex, 'hex');
    if (salt.length < 8 || expected.length < 32) {
      return false;
    }

    const derived = await deriveScryptKey(password, salt, expected.length, {
      N,
      r,
      p,
      maxmem: 128 * 1024 * 1024,
    });

    if (derived.length !== expected.length) {
      return false;
    }

    return timingSafeEqual(derived, expected);
  }

  if (isBcryptHash(storedHash)) {
    return bcrypt.compare(password, storedHash);
  }

  return false;
}

export function isLegacyBcryptHash(storedHash: string): boolean {
  return isBcryptHash(storedHash);
}
