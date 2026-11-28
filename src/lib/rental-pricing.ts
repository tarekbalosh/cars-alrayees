import {
  RENTAL_PRICING_CONFIG,
  type RentalPricingStrategy,
} from '@/config/pricing';
import type { Locale } from '@/i18n/config';

export interface CarPricingRates {
  dailyRate: number | string;
  weeklyRate?: number | string | null;
  monthlyRate?: number | string | null;
  securityDeposit?: number | string | null;
  currency?: string;
}

export interface RentalPriceBreakdownParts {
  months: number;
  weeks: number;
  days: number;
}

export interface RentalPriceCalculation {
  requestedDays: number;
  billedDays: number;
  strategy: RentalPricingStrategy;
  rentalAmount: number;
  effectiveDailyRate: number;
  breakdown: RentalPriceBreakdownParts;
  /** True when a shorter stay (e.g. 29 days) was capped at the cheaper next-tier package (e.g. 1 month) */
  cappedToLargerTier: boolean;
  /** True when a short breakdown line should be displayed (durations other than exact 1, 7, or 30) */
  showBreakdown: boolean;
}

export interface PricingTierOption {
  id: 'daily' | 'weekly' | 'monthly';
  days: number;
  price: number;
  equivalentDailyRate: number;
  /** Positive integer percentage saved vs dailyRate * days; 0 when no savings */
  savingsPercent: number;
}

export class RentalDurationValidationError extends Error {
  code = 'INVALID_RENTAL_DURATION' as const;

  constructor(message: string) {
    super(message);
    this.name = 'RentalDurationValidationError';
  }
}

function toPositiveRate(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num <= 0) return null;
  return num;
}

function roundCurrency(amount: number): number {
  return Math.round(amount * 100) / 100;
}

/**
 * Gently clamps an untrusted UI duration value into `[minDays, maxDays]`.
 * Intended for interactive form controls so invalid input never throws in the UI.
 */
export function clampRentalDays(
  raw: number | string | null | undefined,
  minDays = RENTAL_PRICING_CONFIG.minDays,
  maxDays = RENTAL_PRICING_CONFIG.maxDays
): number {
  const num = typeof raw === 'number' ? raw : parseInt(String(raw ?? ''), 10);
  if (!Number.isFinite(num) || Number.isNaN(num)) return minDays;
  const floored = Math.floor(num);
  if (floored < minDays) return minDays;
  if (floored > maxDays) return maxDays;
  return floored;
}

/**
 * Strictly validates rental duration on the server (rejects <= 0, > maxDays, non-integers, NaN).
 */
export function validateRentalDaysStrict(
  days: number,
  minDays = RENTAL_PRICING_CONFIG.minDays,
  maxDays = RENTAL_PRICING_CONFIG.maxDays
): number {
  if (!Number.isFinite(days) || !Number.isInteger(days)) {
    throw new RentalDurationValidationError(
      'Rental duration must be a valid whole number of days.'
    );
  }
  if (days < minDays || days > maxDays) {
    throw new RentalDurationValidationError(
      `Rental duration must be between ${minDays} and ${maxDays} days.`
    );
  }
  return days;
}

/**
 * Computes and strictly validates integer rental days from pickup & return dates on the server.
 * Rejects invalid dates, inverted ranges (`returnDate < pickupDate`), and stays exceeding `maxDays`.
 */
export function calculateValidatedDaysFromDates(
  pickupDate: Date,
  returnDate: Date,
  minDays = RENTAL_PRICING_CONFIG.minDays,
  maxDays = RENTAL_PRICING_CONFIG.maxDays
): number {
  if (
    !(pickupDate instanceof Date) ||
    !(returnDate instanceof Date) ||
    Number.isNaN(pickupDate.getTime()) ||
    Number.isNaN(returnDate.getTime())
  ) {
    throw new RentalDurationValidationError(
      'Pickup date and return date must be valid dates.'
    );
  }

  const diffMs = returnDate.getTime() - pickupDate.getTime();
  if (diffMs < 0) {
    throw new RentalDurationValidationError(
      'Return date cannot be earlier than pickup date.'
    );
  }

  const rawDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  const days = rawDays === 0 ? 1 : rawDays;
  return validateRentalDaysStrict(days, minDays, maxDays);
}

/**
 * Single shared pricing engine used identically by the car details widget,
 * checkout summary, and server-side `/api/bookings` + Fiuu payment creation.
 */
export function calculateRentalPrice(
  pricing: CarPricingRates,
  rawDays: number,
  options?: {
    strategy?: RentalPricingStrategy;
    strict?: boolean;
  }
): RentalPriceCalculation {
  const strategy = options?.strategy ?? RENTAL_PRICING_CONFIG.strategy;
  const days = options?.strict
    ? validateRentalDaysStrict(rawDays)
    : clampRentalDays(rawDays);

  const dailyRate = toPositiveRate(pricing.dailyRate);
  if (!dailyRate) {
    throw new RentalDurationValidationError('Vehicle daily rate is invalid or missing.');
  }

  const weeklyRate = toPositiveRate(pricing.weeklyRate);
  const monthlyRate = toPositiveRate(pricing.monthlyRate);
  const { weekDays, monthDays } = RENTAL_PRICING_CONFIG;

  if (strategy === 'exact_tier_only') {
    if (days === monthDays && monthlyRate !== null) {
      return {
        requestedDays: days,
        billedDays: days,
        strategy,
        rentalAmount: roundCurrency(monthlyRate),
        effectiveDailyRate: roundCurrency(monthlyRate / days),
        breakdown: { months: 1, weeks: 0, days: 0 },
        cappedToLargerTier: false,
        showBreakdown: false,
      };
    }
    if (days === weekDays && weeklyRate !== null) {
      return {
        requestedDays: days,
        billedDays: days,
        strategy,
        rentalAmount: roundCurrency(weeklyRate),
        effectiveDailyRate: roundCurrency(weeklyRate / days),
        breakdown: { months: 0, weeks: 1, days: 0 },
        cappedToLargerTier: false,
        showBreakdown: false,
      };
    }
    const total = roundCurrency(dailyRate * days);
    return {
      requestedDays: days,
      billedDays: days,
      strategy,
      rentalAmount: total,
      effectiveDailyRate: roundCurrency(dailyRate),
      breakdown: { months: 0, weeks: 0, days },
      cappedToLargerTier: false,
      showBreakdown: days !== 1 && days !== weekDays && days !== monthDays,
    };
  }

  // Strategy: 'optimal_combination'
  // Exact minimum-cost DP over available packages (1d, 7d, 30d),
  // searching up to `days + (monthDays - 1)` so a shorter stay NEVER exceeds
  // the price of the next larger package (e.g. 29 days capped at 1 month rate).
  const maxHorizon = days + (monthlyRate !== null ? monthDays - 1 : weeklyRate !== null ? weekDays - 1 : 0);

  interface DpState {
    cost: number;
    months: number;
    weeks: number;
    days: number;
  }

  const dp: DpState[] = new Array(maxHorizon + 1);
  dp[0] = { cost: 0, months: 0, weeks: 0, days: 0 };

  for (let d = 1; d <= maxHorizon; d++) {
    let best: DpState = {
      cost: dp[d - 1].cost + dailyRate,
      months: dp[d - 1].months,
      weeks: dp[d - 1].weeks,
      days: dp[d - 1].days + 1,
    };

    if (weeklyRate !== null && d >= weekDays) {
      const prev = dp[d - weekDays];
      const candCost = prev.cost + weeklyRate;
      if (candCost < best.cost - 1e-9 || (Math.abs(candCost - best.cost) <= 1e-9 && d === weekDays)) {
        best = {
          cost: candCost,
          months: prev.months,
          weeks: prev.weeks + 1,
          days: prev.days,
        };
      }
    }

    if (monthlyRate !== null && d >= monthDays) {
      const prev = dp[d - monthDays];
      const candCost = prev.cost + monthlyRate;
      if (candCost < best.cost - 1e-9 || (Math.abs(candCost - best.cost) <= 1e-9 && d === monthDays)) {
        best = {
          cost: candCost,
          months: prev.months + 1,
          weeks: prev.weeks,
          days: prev.days,
        };
      }
    }

    dp[d] = best;
  }

  // Pick the cheapest state covering at least `days` days.
  // Strict `<` ensures we only cap to a larger package (k > days) if it is strictly cheaper.
  let chosenDays = days;
  let chosen = dp[days];
  for (let k = days + 1; k <= maxHorizon; k++) {
    if (dp[k].cost < chosen.cost - 1e-9) {
      chosen = dp[k];
      chosenDays = k;
    }
  }

  const rentalAmount = roundCurrency(chosen.cost);
  const cappedToLargerTier = chosenDays > days;
  const isStandardSingleTier =
    (days === 1 && !cappedToLargerTier) ||
    (days === weekDays && chosen.months === 0 && chosen.weeks === 1 && chosen.days === 0) ||
    (days === monthDays && chosen.months === 1 && chosen.weeks === 0 && chosen.days === 0);

  return {
    requestedDays: days,
    billedDays: chosenDays,
    strategy,
    rentalAmount,
    effectiveDailyRate: roundCurrency(rentalAmount / days),
    breakdown: {
      months: chosen.months,
      weeks: chosen.weeks,
      days: chosen.days,
    },
    cappedToLargerTier,
    showBreakdown: !isStandardSingleTier,
  };
}

/**
 * Builds the available tier cards (Daily | Weekly | Monthly) directly from vehicle pricing data.
 * Omits Weekly or Monthly cleanly if not defined (> 0) for a given car — never invents prices.
 */
export function buildPricingTierOptions(
  pricing: CarPricingRates
): PricingTierOption[] {
  const dailyRate = toPositiveRate(pricing.dailyRate);
  if (!dailyRate) return [];

  const options: PricingTierOption[] = [
    {
      id: 'daily',
      days: 1,
      price: roundCurrency(dailyRate),
      equivalentDailyRate: roundCurrency(dailyRate),
      savingsPercent: 0,
    },
  ];

  const weeklyRate = toPositiveRate(pricing.weeklyRate);
  if (weeklyRate !== null) {
    const baseline = dailyRate * RENTAL_PRICING_CONFIG.weekDays;
    const rawPct = Math.round(((baseline - weeklyRate) / baseline) * 100);
    options.push({
      id: 'weekly',
      days: RENTAL_PRICING_CONFIG.weekDays,
      price: roundCurrency(weeklyRate),
      equivalentDailyRate: Math.round(weeklyRate / RENTAL_PRICING_CONFIG.weekDays),
      savingsPercent: rawPct > 0 ? rawPct : 0,
    });
  }

  const monthlyRate = toPositiveRate(pricing.monthlyRate);
  if (monthlyRate !== null) {
    const baseline = dailyRate * RENTAL_PRICING_CONFIG.monthDays;
    const rawPct = Math.round(((baseline - monthlyRate) / baseline) * 100);
    options.push({
      id: 'monthly',
      days: RENTAL_PRICING_CONFIG.monthDays,
      price: roundCurrency(monthlyRate),
      equivalentDailyRate: Math.round(monthlyRate / RENTAL_PRICING_CONFIG.monthDays),
      savingsPercent: rawPct > 0 ? rawPct : 0,
    });
  }

  return options;
}

function formatArabicUnit(
  count: number,
  singular: string,
  dual: string,
  plural3to10: string,
  accusative11Plus: string
): string {
  if (count === 1) return `1 ${singular}`;
  if (count === 2) return dual;
  if (count >= 3 && count <= 10) return `${count} ${plural3to10}`;
  return `${count} ${accusative11Plus}`;
}

/**
 * Formats a concise localized duration pricing breakdown (e.g. "1 week + 3 days" / "1 أسبوع + 3 أيام").
 */
export function formatRentalBreakdown(
  calc: RentalPriceCalculation,
  lang: Locale
): string {
  const parts: string[] = [];
  const { months, weeks, days } = calc.breakdown;

  if (lang === 'ar') {
    if (months > 0) {
      parts.push(formatArabicUnit(months, 'شهر', 'شهران', 'أشهر', 'شهرًا'));
    }
    if (weeks > 0) {
      parts.push(formatArabicUnit(weeks, 'أسبوع', 'أسبوعان', 'أسابيع', 'أسبوعًا'));
    }
    if (days > 0) {
      parts.push(formatArabicUnit(days, 'يوم', 'يومان', 'أيام', 'يومًا'));
    }
    const joined = parts.join(' + ');
    if (calc.cappedToLargerTier) {
      return `أفضل باقة: ${joined} (أوفر من الحساب اليومي لـ ${calc.requestedDays} يومًا)`;
    }
    return joined;
  }

  if (months > 0) {
    parts.push(`${months} ${months === 1 ? 'month' : 'months'}`);
  }
  if (weeks > 0) {
    parts.push(`${weeks} ${weeks === 1 ? 'week' : 'weeks'}`);
  }
  if (days > 0) {
    parts.push(`${days} ${days === 1 ? 'day' : 'days'}`);
  }
  const joined = parts.join(' + ');
  if (calc.cappedToLargerTier) {
    return `Best rate: ${joined} package (lower than ${calc.requestedDays}-day rate)`;
  }
  return joined;
}
