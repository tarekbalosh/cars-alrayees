import type { RentalPeriod } from '@/core/domain';
import {
  calculateRentalPrice,
  type CarPricingRates,
  type RentalPriceCalculation,
} from '@/lib/rental-pricing';
import { RENTAL_PRICING_CONFIG } from '@/config/pricing';

class PricingServiceImpl {
  calculateForCar(
    pricing: CarPricingRates,
    days: number,
    options?: { strict?: boolean }
  ): RentalPriceCalculation {
    return calculateRentalPrice(pricing, days, options);
  }

  calculateTotal(
    dailyRate: number,
    weeklyRate: number,
    monthlyRate: number,
    _period: RentalPeriod,
    days: number
  ): number {
    return calculateRentalPrice(
      { dailyRate, weeklyRate, monthlyRate },
      days,
      { strict: true }
    ).rentalAmount;
  }

  determinePeriod(days: number): RentalPeriod {
    if (days >= RENTAL_PRICING_CONFIG.monthDays) return 'MONTHLY';
    if (days >= RENTAL_PRICING_CONFIG.weekDays) return 'WEEKLY';
    return 'DAILY';
  }

  getRateForPeriod(
    dailyRate: number,
    weeklyRate: number,
    monthlyRate: number,
    period: RentalPeriod
  ): number {
    switch (period) {
      case 'DAILY':
        return dailyRate;
      case 'WEEKLY':
        return weeklyRate;
      case 'MONTHLY':
        return monthlyRate;
    }
  }
}

export const PricingService = new PricingServiceImpl();
