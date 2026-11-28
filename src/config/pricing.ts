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
} as const;
