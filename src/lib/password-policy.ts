export const MIN_PASSWORD_LENGTH = 4;
export const MAX_PASSWORD_LENGTH = 128;
export const GENERATED_PASSWORD_LENGTH = 16;

export type PasswordValidationErrorCode =
  | 'CURRENT_REQUIRED'
  | 'NEW_REQUIRED'
  | 'TOO_SHORT'
  | 'TOO_LONG'
  | 'SAME_AS_CURRENT'
  | 'CONFIRM_MISMATCH';

export interface PasswordChecks {
  minLength: boolean;
  maxLength: boolean;
  hasLowercase: boolean;
  hasUppercase: boolean;
  hasNumber: boolean;
  hasSymbol: boolean;
  notSameAsCurrent: boolean;
  matchesConfirm: boolean;
}

export interface PasswordValidationResult {
  valid: boolean;
  errorCode?: PasswordValidationErrorCode;
  checks: PasswordChecks;
}

export type PasswordStrengthLevel = 'empty' | 'weak' | 'fair' | 'good' | 'strong';

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  level: PasswordStrengthLevel;
}

export function evaluatePasswordChecks({
  currentPassword = '',
  newPassword,
  confirmPassword,
}: {
  currentPassword?: string;
  newPassword: string;
  confirmPassword?: string;
}): PasswordChecks {
  const minLength = newPassword.length >= MIN_PASSWORD_LENGTH;
  const maxLength = newPassword.length <= MAX_PASSWORD_LENGTH;
  const hasLowercase = /[a-z]/.test(newPassword);
  const hasUppercase = /[A-Z]/.test(newPassword);
  const hasNumber = /\d/.test(newPassword);
  const hasSymbol = /[^A-Za-z0-9]/.test(newPassword);
  const notSameAsCurrent =
    newPassword.length > 0 &&
    (currentPassword.length === 0 || newPassword !== currentPassword);
  const matchesConfirm =
    confirmPassword === undefined
      ? true
      : newPassword.length > 0 && newPassword === confirmPassword;

  return {
    minLength,
    maxLength,
    hasLowercase,
    hasUppercase,
    hasNumber,
    hasSymbol,
    notSameAsCurrent,
    matchesConfirm,
  };
}

export function validatePasswordChangeInput({
  currentPassword,
  newPassword,
  confirmPassword,
}: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): PasswordValidationResult {
  const checks = evaluatePasswordChecks({
    currentPassword,
    newPassword,
    confirmPassword,
  });

  if (!currentPassword) {
    return { valid: false, errorCode: 'CURRENT_REQUIRED', checks };
  }
  if (!newPassword) {
    return { valid: false, errorCode: 'NEW_REQUIRED', checks };
  }
  if (!checks.minLength) {
    return { valid: false, errorCode: 'TOO_SHORT', checks };
  }
  if (!checks.maxLength) {
    return { valid: false, errorCode: 'TOO_LONG', checks };
  }
  if (!checks.notSameAsCurrent) {
    return { valid: false, errorCode: 'SAME_AS_CURRENT', checks };
  }
  if (!checks.matchesConfirm) {
    return { valid: false, errorCode: 'CONFIRM_MISMATCH', checks };
  }

  return { valid: true, checks };
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  if (!password) {
    return { score: 0, level: 'empty' };
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    return { score: 1, level: 'weak' };
  }

  const checks = evaluatePasswordChecks({ newPassword: password });
  const classCount = [
    checks.hasLowercase,
    checks.hasUppercase,
    checks.hasNumber,
    checks.hasSymbol,
  ].filter(Boolean).length;

  let points = 0;
  if (password.length >= 4) points += 1;
  if (password.length >= 8) points += 1;
  if (password.length >= 12) points += 1;
  if (classCount >= 2) points += 1;
  if (classCount >= 3 && password.length >= 12) points += 1;

  if (points <= 1) return { score: 1, level: 'weak' };
  if (points === 2) return { score: 2, level: 'fair' };
  if (points === 3 || points === 4) return { score: 3, level: 'good' };
  return { score: 4, level: 'strong' };
}

// Unambiguous character sets (excludes visually confusing 0/O, 1/l/I)
const LOWER = 'abcdefghijkmnopqrstuvwxyz';
const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const DIGITS = '23456789';
const SYMBOLS = '!@#$%^&*()-_=+[]{}';
const ALL_CHARS = LOWER + UPPER + DIGITS + SYMBOLS;

function secureRandomInt(maxExclusive: number): number {
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj || typeof cryptoObj.getRandomValues !== 'function') {
    throw new Error('Secure cryptographic random generator is unavailable');
  }
  const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
  const buf = new Uint32Array(1);
  let value = 0;
  do {
    cryptoObj.getRandomValues(buf);
    value = buf[0]!;
  } while (value >= limit);
  return value % maxExclusive;
}

function pickFrom(charset: string): string {
  return charset[secureRandomInt(charset.length)]!;
}

/**
 * Optional strong password generator using `crypto.getRandomValues`.
 */
export function generateStrongPassword(
  length = GENERATED_PASSWORD_LENGTH
): string {
  const finalLength = Math.max(16, Math.min(length, MAX_PASSWORD_LENGTH));

  const chars: string[] = [
    pickFrom(LOWER),
    pickFrom(LOWER),
    pickFrom(UPPER),
    pickFrom(UPPER),
    pickFrom(DIGITS),
    pickFrom(DIGITS),
    pickFrom(SYMBOLS),
    pickFrom(SYMBOLS),
  ];

  while (chars.length < finalLength) {
    chars.push(pickFrom(ALL_CHARS));
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    const tmp = chars[i]!;
    chars[i] = chars[j]!;
    chars[j] = tmp;
  }

  return chars.join('');
}
