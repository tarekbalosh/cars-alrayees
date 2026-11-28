import { POLICY_VERSION } from '@/config/legal';

export type BookingConsentResult =
  | {
      ok: true;
      termsAcceptedAt: Date;
      termsVersion: string;
    }
  | {
      ok: false;
      code: 'TERMS_NOT_ACCEPTED';
      message: string;
    };

/**
 * Strictly validates that the booking request includes explicit boolean
 * acceptance (`accepted_terms === true`) of the legal policies.
 * Never coerces truthy strings/numbers so client-side bypasses are rejected.
 */
export function validateBookingTermsConsent(
  body: unknown,
  now: Date = new Date(),
  policyVersion: string = POLICY_VERSION
): BookingConsentResult {
  const accepted =
    typeof body === 'object' &&
    body !== null &&
    (body as Record<string, unknown>).accepted_terms === true;

  if (!accepted) {
    return {
      ok: false,
      code: 'TERMS_NOT_ACCEPTED',
      message:
        'Explicit acceptance of the Refund & Return Policy, Terms & Conditions, and Privacy Policy is required before proceeding to payment.',
    };
  }

  return {
    ok: true,
    termsAcceptedAt: now,
    termsVersion: policyVersion?.trim() || POLICY_VERSION,
  };
}
