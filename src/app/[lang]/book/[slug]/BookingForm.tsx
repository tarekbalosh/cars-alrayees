'use client';

import { useState } from 'react';
import { Loader2, AlertCircle, Lock } from 'lucide-react';
import type { Dictionary, Locale } from '@/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface BookingFormProps {
  carId: string;
  initialDays: number;
  pricing: {
    dailyRate: number | string;
    securityDeposit: number | string;
  };
  lang: Locale;
  dict: Dictionary;
}

export function BookingForm({
  carId,
  initialDays,
  lang,
  dict,
}: BookingFormProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          carId,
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
      </div>

      <Button
        type="submit"
        variant="accent"
        size="lg"
        className="w-full"
        disabled={loading}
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
