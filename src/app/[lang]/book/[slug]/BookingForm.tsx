'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Loader2, AlertCircle, Lock } from 'lucide-react';
import type { Dictionary, Locale } from '@/i18n';
import { getLegalRoutes } from '@/config/legal';
import { RENTAL_PRICING_CONFIG } from '@/config/pricing';
import {
  calculateRentalPrice,
  formatRentalBreakdown,
} from '@/lib/rental-pricing';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface BookingFormProps {
  carId: string;
  initialDays: number;
  pricing: {
    dailyRate: number | string;
    weeklyRate?: number | string | null;
    monthlyRate?: number | string | null;
    securityDeposit: number | string;
  };
  lang: Locale;
  dict: Dictionary;
}

export function BookingForm({
  carId,
  initialDays,
  pricing,
  lang,
  dict,
}: BookingFormProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [consentError, setConsentError] = useState<string | null>(null);
  const legalRoutes = getLegalRoutes(lang);

  const today = new Date();
  const tmr = new Date(today);
  tmr.setDate(tmr.getDate() + 1);

  const future = new Date(tmr);
  future.setDate(future.getDate() + initialDays);

  const defaultLocation = dict.booking.mainOffice;

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    pickupDate: tmr.toISOString().split('T')[0],
    pickupTime: '10:00',
    returnDate: future.toISOString().split('T')[0],
    returnTime: '10:00',
    pickupLocation: defaultLocation,
    returnLocation: defaultLocation,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!acceptedTerms) {
      setConsentError(dict.booking.consentRequiredError);
      setError(dict.booking.consentRequiredError);
      return;
    }

    setLoading(true);
    setError(null);
    setConsentError(null);

    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          carId,
          locale: lang,
          accepted_terms: acceptedTerms,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to create booking');
      }

      if (data.payment && data.payment.paymentUrl) {
        const form = document.createElement('form');
        form.method = 'POST';
        form.action = data.payment.paymentUrl;

        Object.keys(data.payment.parameters).forEach((key) => {
          const hiddenField = document.createElement('input');
          hiddenField.type = 'hidden';
          hiddenField.name = key;
          hiddenField.value = data.payment.parameters[key];
          form.appendChild(hiddenField);
        });

        document.body.appendChild(form);
        form.submit();
      } else {
        throw new Error('Payment gateway error');
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : lang === 'ar'
          ? 'حدث خطأ أثناء إنشاء الحجز'
          : 'Failed to create booking'
      );
      setLoading(false);
    }
  };

  const todayIso = new Date().toISOString().split('T')[0];

  const liveDays = (() => {
    const p = new Date(formData.pickupDate);
    const r = new Date(formData.returnDate);
    if (Number.isNaN(p.getTime()) || Number.isNaN(r.getTime())) return null;
    const diffMs = r.getTime() - p.getTime();
    if (diffMs < 0) return null;
    const raw = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    return raw === 0 ? 1 : raw;
  })();

  const durationOutOfRange =
    liveDays === null ||
    liveDays < RENTAL_PRICING_CONFIG.minDays ||
    liveDays > RENTAL_PRICING_CONFIG.maxDays;

  const depositAmount = Math.max(0, Number(pricing.securityDeposit) || 0);
  const liveEstimate =
    !durationOutOfRange && liveDays !== null
      ? calculateRentalPrice(pricing, liveDays)
      : null;
  const liveTotalPayable = liveEstimate
    ? Math.round((liveEstimate.rentalAmount + depositAmount) * 100) / 100
    : null;
  const liveBreakdown =
    liveEstimate && liveEstimate.showBreakdown
      ? formatRentalBreakdown(liveEstimate, lang)
      : null;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive-soft px-4 py-3 text-sm font-medium text-destructive-soft-foreground"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="firstName">
            {dict.booking.firstName} <span className="text-destructive">*</span>
          </Label>
          <Input
            id="firstName"
            name="firstName"
            required
            autoComplete="given-name"
            value={formData.firstName}
            onChange={handleChange}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="lastName">
            {dict.booking.lastName} <span className="text-destructive">*</span>
          </Label>
          <Input
            id="lastName"
            name="lastName"
            required
            autoComplete="family-name"
            value={formData.lastName}
            onChange={handleChange}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="email">
            {dict.booking.email} <span className="text-destructive">*</span>
          </Label>
          <Input
            id="email"
            type="email"
            name="email"
            dir="ltr"
            required
            autoComplete="email"
            value={formData.email}
            onChange={handleChange}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">
            {dict.booking.phone} <span className="text-destructive">*</span>
          </Label>
          <Input
            id="phone"
            type="tel"
            name="phone"
            dir="ltr"
            required
            autoComplete="tel"
            value={formData.phone}
            onChange={handleChange}
          />
        </div>
      </div>

      <div className="border-t border-border pt-6 space-y-4">
        <h3 className="font-heading text-base font-bold text-foreground">
          {dict.booking.pickupReturn}
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="pickupDate">
              {dict.booking.pickupDate} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="pickupDate"
              type="date"
              name="pickupDate"
              required
              min={todayIso}
              value={formData.pickupDate}
              onChange={handleChange}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pickupTime">
              {dict.booking.pickupTime} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="pickupTime"
              type="time"
              name="pickupTime"
              required
              value={formData.pickupTime}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="returnDate">
              {dict.booking.returnDate} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="returnDate"
              type="date"
              name="returnDate"
              required
              min={formData.pickupDate}
              value={formData.returnDate}
              onChange={handleChange}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="returnTime">
              {dict.booking.returnTime} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="returnTime"
              type="time"
              name="returnTime"
              required
              value={formData.returnTime}
              onChange={handleChange}
            />
          </div>
        </div>
        <div className="rounded-xl border border-primary/15 bg-primary/5 px-4 py-3 text-sm">
          {liveEstimate && liveTotalPayable !== null ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  {lang === 'ar'
                    ? `الإيجار (${liveEstimate.requestedDays} يوم)`
                    : `Rental (${liveEstimate.requestedDays} ${liveEstimate.requestedDays === 1 ? 'day' : 'days'})`}
                </span>
                <span className="font-medium text-foreground tabular-nums">
                  {liveEstimate.rentalAmount.toLocaleString()} {dict.common.currency}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>{dict.booking.securityDeposit}</span>
                <span className="font-medium text-foreground tabular-nums">
                  {depositAmount.toLocaleString()} {dict.common.currency}
                </span>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-primary/15 pt-2">
                <div className="space-y-0.5">
                  <span className="font-semibold text-primary block">
                    {dict.booking.expectedTotal}
                  </span>
                  {liveBreakdown && (
                    <span className="text-xs text-muted-foreground block">
                      {liveBreakdown}
                    </span>
                  )}
                </div>
                <span className="font-heading text-lg font-extrabold text-primary tabular-nums">
                  {liveTotalPayable.toLocaleString()} {dict.common.currency}
                </span>
              </div>
            </div>
          ) : (
            <p className="text-xs font-medium text-destructive">
              {lang === 'ar'
                ? `يجب أن تكون مدة الإيجار بين ${RENTAL_PRICING_CONFIG.minDays} و${RENTAL_PRICING_CONFIG.maxDays} يومًا وأن يكون تاريخ التسليم بعد تاريخ الاستلام.`
                : `Rental duration must be between ${RENTAL_PRICING_CONFIG.minDays} and ${RENTAL_PRICING_CONFIG.maxDays} days with a valid return date.`}
            </p>
          )}
        </div>
      </div>

      {/* Explicit Legal Policy Consent (Unchecked by Default) */}
      <div className="rounded-xl border border-border bg-surface-subtle/70 p-4 space-y-2">
        <div className="flex items-start gap-3">
          <input
            id="accept-terms"
            name="accepted_terms"
            type="checkbox"
            checked={acceptedTerms}
            onChange={(e) => {
              const checked = e.target.checked;
              setAcceptedTerms(checked);
              if (checked) {
                setConsentError(null);
                if (error === dict.booking.consentRequiredError) {
                  setError(null);
                }
              }
            }}
            aria-required="true"
            aria-invalid={Boolean(consentError)}
            aria-describedby={consentError ? 'accept-terms-error' : undefined}
            className="mt-1 size-4 shrink-0 rounded border-input accent-primary cursor-pointer"
          />
          <label
            htmlFor="accept-terms"
            className="text-sm leading-relaxed text-foreground cursor-pointer select-none"
          >
            {dict.booking.consentPrefix}{' '}
            <Link
              href={legalRoutes.refundPolicy}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-primary underline underline-offset-4 hover:text-brand-accent transition-colors"
            >
              {dict.booking.refundPolicyLabel}
            </Link>
            {dict.booking.consentComma}{' '}
            <Link
              href={legalRoutes.terms}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-primary underline underline-offset-4 hover:text-brand-accent transition-colors"
            >
              {dict.booking.termsLabel}
            </Link>{' '}
            {dict.booking.consentAnd}{' '}
            <Link
              href={legalRoutes.privacy}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-primary underline underline-offset-4 hover:text-brand-accent transition-colors"
            >
              {dict.booking.privacyLabel}
            </Link>
            .
          </label>
        </div>

        {consentError && (
          <p
            id="accept-terms-error"
            role="alert"
            className="text-xs font-medium text-destructive ps-7"
          >
            {consentError}
          </p>
        )}
      </div>

      <Button
        type="submit"
        variant="accent"
        size="lg"
        className="w-full"
        disabled={loading || !acceptedTerms || durationOutOfRange}
      >
        {loading ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Lock className="size-4" aria-hidden="true" />
        )}
        <span>{loading ? dict.booking.processing : dict.booking.proceed}</span>
      </Button>
    </form>
  );
}
