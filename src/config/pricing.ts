export type RentalPricingStrategy = 'optimal_combination' | 'exact_tier_only';

/**
 * Central rental pricing configuration.
 *
 * Switching `strategy` changes pricing behavior identically across the client
 * widget, booking summary, and server-side `/api/bookings` + Fiuu payment calculation:
 *
 * - `'optimal_combination'` (recommended default):
 *   Splits any rental duration into the lowest-cost combination of months (30d),
 *   weeks (7d), and days (1d), while capping totals so a shorter duration never
 *   costs more than the next larger package (e.g. 29 days never exceeds 30-day monthly rate).
 *
 * - `'exact_tier_only'`:
 *   Applies weeklyRate ONLY when days === 7 and monthlyRate ONLY when days === 30;
 *   all other durations are charged strictly as `days * dailyRate`.
 */
export const RENTAL_PRICING_CONFIG = {
  strategy: 'optimal_combination' as RentalPricingStrategy,
  minDays: 1,
  maxDays: 90,
  weekDays: 7,
  monthDays: 30,
  defaultPendingExpiryMinutes: 30,
  minPendingExpiryMinutes: 5,
  maxPendingExpiryMinutes: 120,
} as const;

export function getPendingBookingExpiryMinutes(): number {
  const raw = process.env.BOOKING_PENDING_EXPIRY_MINUTES;
  if (!raw) return RENTAL_PRICING_CONFIG.defaultPendingExpiryMinutes;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) {
    return RENTAL_PRICING_CONFIG.defaultPendingExpiryMinutes;
  }
  return Math.min(
    RENTAL_PRICING_CONFIG.maxPendingExpiryMinutes,
    Math.max(RENTAL_PRICING_CONFIG.minPendingExpiryMinutes, parsed)
  );
}
