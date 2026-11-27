'use client';

import * as React from 'react';
import Link from 'next/link';
import { CalendarDays, MessageCircle, ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';

interface Pricing {
  dailyRate: number | string;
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
  const [days, setDays] = React.useState<number>(1);
  const isRtl = lang === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const dailyRateNum = pricing ? Number(pricing.dailyRate) : 0;
  const effectiveDays = Math.max(1, days);
  const totalPrice = dailyRateNum * effectiveDays;

  const checkoutUrl = `/${lang}/book/${carSlug}?days=${effectiveDays}`;

  const whatsappDigits = whatsappNumber.replace(/[^\d]/g, '');
  const whatsappMessage = isRtl
    ? `مرحباً، أود الاستفسار عن سيارة ${carBrand} ${carModel} لمدة ${effectiveDays} يوم.`
    : `Hello, I would like to inquire about ${carBrand} ${carModel} for ${effectiveDays} day(s).`;
  const whatsappHref = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
    whatsappMessage
  )}`;

  const handleDaysChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    if (!Number.isNaN(val) && val > 0) {
      setDays(val);
    } else if (e.target.value === '') {
      setDays(0);
    }
  };

  const handleBlur = () => {
    if (days < 1) {
      setDays(1);
    }
  };

  return (
    <Card className="bg-surface-subtle/60">
      <CardContent className="space-y-6">
        {pricing ? (
          <>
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

            <div className="space-y-3 rounded-xl border border-border bg-card p-4">
              <Label
                htmlFor="rental-days"
                className="text-sm font-semibold flex items-center gap-2 text-foreground"
              >
                <CalendarDays className="size-4 text-primary" aria-hidden="true" />
                <span>{t.rentalDuration}</span>
              </Label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-stretch">
                <div>
                  <Input
                    id="rental-days"
                    type="number"
                    min="1"
                    value={days === 0 ? '' : days}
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
                    {totalPrice.toLocaleString()}{' '}
                    <span className="text-sm font-semibold text-muted-foreground">
                      {t.currency}
                    </span>
                  </span>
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

          <Button variant="outline" size="lg" asChild className="sm:w-auto">
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="size-4" aria-hidden="true" />
              <span>{t.inquireWhatsApp}</span>
            </a>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
