'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import type { Locale } from '@/i18n';

interface PaymentStatusPollerProps {
  orderId: string;
  locale: Locale;
}

const POLL_INTERVAL_MS = 3000;
const MAX_POLL_ATTEMPTS = 20;

export function PaymentStatusPoller({
  orderId,
  locale,
}: PaymentStatusPollerProps) {
  const router = useRouter();
  const [polling, setPolling] = useState(true);

  useEffect(() => {
    let active = true;
    let attempts = 0;

    async function checkStatus() {
      if (!active) return;
      attempts += 1;

      try {
        const res = await fetch(
          `/api/bookings/${encodeURIComponent(orderId)}/status`,
          { cache: 'no-store' }
        );
        if (res.ok) {
          const data = (await res.json()) as {
            success?: boolean;
            status?: string;
          };
          const status = data.status;

          if (
            status === 'PAID' ||
            status === 'CONFIRMED' ||
            status === 'ACTIVE' ||
            status === 'COMPLETED'
          ) {
            if (!active) return;
            setPolling(false);
            router.replace(
              `/${locale}/payment/success?orderid=${encodeURIComponent(orderId)}`
            );
            router.refresh();
            return;
          }

          if (
            status === 'CANCELLED' ||
            status === 'EXPIRED' ||
            status === 'REFUNDED'
          ) {
            if (!active) return;
            setPolling(false);
            router.replace(
              `/${locale}/payment/failed?orderid=${encodeURIComponent(orderId)}`
            );
            router.refresh();
            return;
          }
        }
      } catch {
        // Ignore transient network errors and continue polling
      }

      if (attempts >= MAX_POLL_ATTEMPTS) {
        if (active) setPolling(false);
        return;
      }

      if (active) {
        timer = setTimeout(checkStatus, POLL_INTERVAL_MS);
      }
    }

    let timer = setTimeout(checkStatus, POLL_INTERVAL_MS);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [orderId, locale, router]);

  if (!polling) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="inline-flex items-center justify-center gap-2 rounded-full border border-warning/30 bg-warning-soft/60 px-4 py-1.5 text-xs font-medium text-warning-soft-foreground"
    >
      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
      <span>
        {locale === 'ar'
          ? 'جارٍ التحقق تلقائياً من تأكيد الدفع...'
          : 'Automatically checking payment confirmation...'}
      </span>
    </div>
  );
}
