'use client';

import * as React from 'react';
import Link from 'next/link';
import { CalendarDays, MessageCircle, ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { Locale } from '@/i18n/config';
import { RENTAL_PRICING_CONFIG } from '@/config/pricing';
import {
  buildPricingTierOptions,
  calculateRentalPrice,
  clampRentalDays,
  formatRentalBreakdown,
  type CarPricingRates,
} from '@/lib/rental-pricing';

interface Pricing extends CarPricingRates {
  dailyRate: number | string;
  weeklyRate?: number | string | null;
  monthlyRate?: number | string | null;
  securityDeposit: number | string;
}

interface Translations {
  currency: string;
  perDay: string;
  securityDeposit: string;
  inquireWhatsApp: string;
  bookNow: string;
  rentalDuration: string;
  totalPrice: string;
  daily?: string;
  weekly?: string;
  monthly?: string;
  forOneDay?: string;
  forSevenDays?: string;
  forThirtyDays?: string;
  savePrefix?: string;
  quickDurationLabel?: string;
  pricingOptionsLabel?: string;
}

interface CarBookingWidgetProps {
  pricing: Pricing | null;
  carBrand: string;
  carModel: string;
  carSlug: string;
  whatsappNumber: string;
  t: Translations;
  lang: string;
  isAvailable: boolean;
}

export function CarBookingWidget({
  pricing,
  carBrand,
  carModel,
  carSlug,
  whatsappNumber,
  t,
  lang,
  isAvailable,
}: CarBookingWidgetProps) {
  const [daysInput, setDaysInput] = React.useState<string>('1');
  const locale: Locale = lang === 'ar' ? 'ar' : 'en';
  const isRtl = locale === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const { minDays, maxDays, weekDays, monthDays } = RENTAL_PRICING_CONFIG;

  const parsedInput = parseInt(daysInput, 10);
  const effectiveDays =
    daysInput.trim() === '' || Number.isNaN(parsedInput)
      ? minDays
      : clampRentalDays(parsedInput, minDays, maxDays);

  const tierOptions = React.useMemo(
    () => (pricing ? buildPricingTierOptions(pricing) : []),
    [pricing]
  );

  const hasWeekly = tierOptions.some((o) => o.id === 'weekly');
  const hasMonthly = tierOptions.some((o) => o.id === 'monthly');
  const showQuickSegmented = hasWeekly || hasMonthly;

  const priceCalc = React.useMemo(() => {
    if (!pricing) return null;
    try {
      return calculateRentalPrice(pricing, effectiveDays);
    } catch {
      return null;
    }
  }, [pricing, effectiveDays]);

  const estimatedTotal = priceCalc?.rentalAmount ?? 0;
  const breakdownLabel =
    priceCalc && priceCalc.showBreakdown
      ? formatRentalBreakdown(priceCalc, locale)
      : null;

  const isWeeklyActive = hasWeekly && effectiveDays === weekDays;
  const isMonthlyActive = hasMonthly && effectiveDays === monthDays;

  const setExactDays = (nextDays: number) => {
    setDaysInput(String(clampRentalDays(nextDays, minDays, maxDays)));
  };

  const toggleQuickDuration = (targetDays: number) => {
    if (effectiveDays === targetDays) {
      setDaysInput(String(minDays));
    } else {
      setDaysInput(String(targetDays));
    }
  };

  const handleDaysChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === '') {
      setDaysInput('');
      return;
    }
    // Strip non-digit characters gently
    const digitsOnly = raw.replace(/[^\d]/g, '');
    if (digitsOnly === '') {
      setDaysInput('');
      return;
    }
    const parsed = parseInt(digitsOnly, 10);
    if (Number.isNaN(parsed)) {
      setDaysInput('');
      return;
    }
    if (parsed > maxDays) {
      setDaysInput(String(maxDays));
      return;
    }
    setDaysInput(String(parsed));
  };

  const handleBlur = () => {
    setDaysInput(String(clampRentalDays(daysInput, minDays, maxDays)));
  };

  // Pass ONLY duration (`days`) to checkout; server recalculates total authoritatively from DB rates
  const checkoutUrl = `/${lang}/book/${carSlug}?days=${effectiveDays}`;

  const whatsappDigits = (whatsappNumber ?? '').replace(/[^\d]/g, '');
  const formattedTotal = estimatedTotal.toLocaleString();
  const whatsappMessage = isRtl
    ? `مرحباً، أود الاستفسار عن سيارة ${carBrand} ${carModel} لمدة ${effectiveDays} يوم، الإجمالي التقديري: ${formattedTotal} ${t.currency}.`
    : `Hello, I would like to inquire about ${carBrand} ${carModel} for ${effectiveDays} day(s), estimated total: ${formattedTotal} ${t.currency}.`;
  const whatsappHref =
    whatsappDigits.length >= 8
      ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(whatsappMessage)}`
      : null;

  const labels = {
    daily: t.daily ?? (isRtl ? 'يومي' : 'Daily'),
    weekly: t.weekly ?? (isRtl ? 'أسبوعي' : 'Weekly'),
    monthly: t.monthly ?? (isRtl ? 'شهري' : 'Monthly'),
    forOneDay: t.forOneDay ?? (isRtl ? 'لليوم' : 'Per day'),
    forSevenDays: t.forSevenDays ?? (isRtl ? '7 أيام' : '7 days'),
    forThirtyDays: t.forThirtyDays ?? (isRtl ? '30 يومًا' : '30 days'),
    savePrefix: t.savePrefix ?? (isRtl ? 'وفّر' : 'Save'),
    quickDurationLabel:
      t.quickDurationLabel ??
      (isRtl ? 'اختيار سريع لمدة الإيجار' : 'Quick rental duration'),
    pricingOptionsLabel:
      t.pricingOptionsLabel ??
      (isRtl ? 'خيارات باقات الأسعار' : 'Rental rate packages'),
    dayUnitShort: isRtl ? 'يوم' : 'day',
  };

  const tierGridCols =
    tierOptions.length === 3
      ? 'grid-cols-3'
      : tierOptions.length === 2
        ? 'grid-cols-2'
        : 'grid-cols-1';

  return (
    <Card className="bg-surface-subtle/60">
      <CardContent className="space-y-5">
        {pricing ? (
          <>
            {/* 1) Quick-Select Segmented Control (Weekly | Monthly) above price */}
            {showQuickSegmented && (
              <div
                role="group"
                aria-label={labels.quickDurationLabel}
                className="inline-grid w-full grid-cols-2 gap-1 rounded-xl border border-border bg-card p-1 shadow-2xs"
              >
                {hasWeekly && (
                  <button
                    type="button"
                    aria-pressed={isWeeklyActive}
                    onClick={() => toggleQuickDuration(weekDays)}
                    className={cn(
                      'inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                      isWeeklyActive
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-foreground/80 hover:bg-surface-subtle hover:text-foreground',
                      !hasMonthly && 'col-span-2'
                    )}
                  >
                    <span>{labels.weekly}</span>
                    <span
                      className={cn(
                        'text-[11px] font-medium tabular-nums',
                        isWeeklyActive
                          ? 'text-primary-foreground/80'
                          : 'text-muted-foreground'
                      )}
                    >
                      ({labels.forSevenDays})
                    </span>
                  </button>
                )}

                {hasMonthly && (
                  <button
                    type="button"
                    aria-pressed={isMonthlyActive}
                    onClick={() => toggleQuickDuration(monthDays)}
                    className={cn(
                      'inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                      isMonthlyActive
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-foreground/80 hover:bg-surface-subtle hover:text-foreground',
                      !hasWeekly && 'col-span-2'
                    )}
                  >
                    <span>{labels.monthly}</span>
                    <span
                      className={cn(
                        'text-[11px] font-medium tabular-nums',
                        isMonthlyActive
                          ? 'text-primary-foreground/80'
                          : 'text-muted-foreground'
                      )}
                    >
                      ({labels.forThirtyDays})
                    </span>
                  </button>
                )}
              </div>
            )}

            {/* Base Daily Rate & Security Deposit Header */}
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-4 border-b border-border">
              <div className="flex items-baseline gap-1.5 tabular-nums">
                <span className="font-heading text-3xl sm:text-4xl font-extrabold text-primary">
                  {Number(pricing.dailyRate).toLocaleString()}
                </span>
                <span className="text-sm font-semibold text-muted-foreground">
                  {t.currency} {t.perDay}
                </span>
              </div>
              <p className="text-sm text-muted-foreground tabular-nums">
                {t.securityDeposit}:{' '}
                <strong className="text-foreground">
                  {Number(pricing.securityDeposit).toLocaleString()} {t.currency}
                </strong>
              </p>
            </div>

            {/* 2) Three Side-by-Side Pricing Option Cards (Daily | Weekly | Monthly) */}
            {tierOptions.length > 0 && (
              <div
                role="group"
                aria-label={labels.pricingOptionsLabel}
                className={cn('grid gap-2 sm:gap-3 items-stretch', tierGridCols)}
              >
                {tierOptions.map((option) => {
                  const isSelected = effectiveDays === option.days;
                  const title =
                    option.id === 'daily'
                      ? labels.daily
                      : option.id === 'weekly'
                        ? labels.weekly
                        : labels.monthly;
                  const durationText =
                    option.id === 'daily'
                      ? labels.forOneDay
                      : option.id === 'weekly'
                        ? labels.forSevenDays
                        : labels.forThirtyDays;

                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setExactDays(option.days)}
                      className={cn(
                        'flex flex-col justify-between rounded-xl border p-2.5 sm:p-3.5 text-start transition-all cursor-pointer h-full min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                        isSelected
                          ? 'border-primary bg-primary/5 ring-1 ring-primary/30 shadow-2xs'
                          : 'border-border bg-card hover:border-primary/40 hover:bg-card/90'
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1 mb-1.5">
                        <span
                          className={cn(
                            'text-xs sm:text-sm font-bold leading-tight',
                            isSelected ? 'text-primary' : 'text-foreground'
                          )}
                        >
                          {title}
                        </span>
                        {option.savingsPercent > 0 && (
                          <span className="inline-flex items-center rounded-full bg-brand-accent/15 px-1.5 py-0.5 text-[10px] font-bold text-primary whitespace-nowrap tabular-nums">
                            {labels.savePrefix} {option.savingsPercent}%
                          </span>
                        )}
                      </div>

                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-baseline gap-x-1 tabular-nums">
                          <span className="font-heading text-sm sm:text-lg font-extrabold text-primary leading-tight">
                            {option.price.toLocaleString()}
                          </span>
                          <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground">
                            {t.currency}
                          </span>
                        </div>
                        <span className="block text-[10px] sm:text-xs text-muted-foreground">
                          {durationText}
                        </span>
                        {option.id !== 'daily' && (
                          <span className="block text-[10px] sm:text-[11px] font-medium text-foreground/75 tabular-nums pt-0.5">
                            ≈ {option.equivalentDailyRate.toLocaleString()}{' '}
                            {t.currency}/{labels.dayUnitShort}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* 3) Duration Input & Estimated Total + Breakdown */}
            <div className="space-y-3 rounded-xl border border-border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <Label
                  htmlFor="rental-days"
                  className="text-sm font-semibold flex items-center gap-2 text-foreground"
                >
                  <CalendarDays
                    className="size-4 text-primary shrink-0"
                    aria-hidden="true"
                  />
                  <span>{t.rentalDuration}</span>
                </Label>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {minDays}–{maxDays} {labels.dayUnitShort}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-stretch">
                <div>
                  <Input
                    id="rental-days"
                    type="number"
                    inputMode="numeric"
                    min={minDays}
                    max={maxDays}
                    value={daysInput}
                    onChange={handleDaysChange}
                    onBlur={handleBlur}
                    className="h-full min-h-14 text-xl text-center font-bold tabular-nums"
                  />
                </div>
                <div className="sm:col-span-2 flex flex-col justify-center rounded-xl border border-primary/15 bg-primary/5 px-4 py-3 text-center">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {t.totalPrice}
                  </span>
                  <span className="font-heading text-2xl sm:text-3xl font-extrabold text-primary tabular-nums">
                    {formattedTotal}{' '}
                    <span className="text-sm font-semibold text-muted-foreground">
                      {t.currency}
                    </span>
                  </span>
                  {breakdownLabel && (
                    <span className="mt-1 text-xs font-medium text-muted-foreground">
                      {breakdownLabel}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </>
        ) : (
          <p className="font-heading text-lg font-bold text-foreground">
            {t.inquireWhatsApp}
          </p>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          {isAvailable ? (
            <Button variant="accent" size="lg" asChild className="flex-1">
              <Link href={checkoutUrl}>
                <span>{t.bookNow}</span>
                <ArrowIcon className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          ) : (
            <Button size="lg" disabled className="flex-1">
              {t.bookNow}
            </Button>
          )}

          {whatsappHref && (
            <Button variant="outline" size="lg" asChild className="sm:w-auto">
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="size-4" aria-hidden="true" />
                <span>{t.inquireWhatsApp}</span>
              </a>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
