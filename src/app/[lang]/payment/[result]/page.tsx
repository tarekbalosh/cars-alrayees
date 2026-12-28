import { notFound } from 'next/navigation';
import Link from 'next/link';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Phone,
  Mail,
  MessageCircle,
} from 'lucide-react';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n';
import { BookingService } from '@/core/services';
import type { BookingWithRelations } from '@/core/domain';
import { getCompanySettings } from '@/lib/company-settings';
import {
  buildMailtoHref,
  buildTelHref,
  buildWhatsAppUrl,
} from '@/lib/company-settings-validation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Container, Section, CTASection } from '@/components/design-system';
import { PaymentStatusPoller } from './PaymentStatusPoller';

export const dynamic = 'force-dynamic';

interface PaymentResultPageProps {
  params: Promise<{ lang: string; result: string }>;
  searchParams: Promise<{ orderid?: string; reason?: string }>;
}

type PaymentResultState = 'success' | 'failed' | 'pending';

function resolveVerifiedResult(
  requestedResult: PaymentResultState,
  booking: BookingWithRelations | null
): PaymentResultState {
  if (!booking) {
    // Never render a confirmed success screen without a verified DB booking
    return requestedResult === 'success' ? 'pending' : requestedResult;
  }

  switch (booking.status) {
    case 'PAID':
    case 'CONFIRMED':
    case 'ACTIVE':
    case 'COMPLETED':
      return 'success';
    case 'CANCELLED':
    case 'EXPIRED':
    case 'REFUNDED':
      return 'failed';
    case 'PENDING_PAYMENT':
    case 'PAYMENT_PROCESSING':
    default:
      // Authoritative backend rule: never show confirmed success until webhook marks PAID/CONFIRMED
      return requestedResult === 'failed' ? 'failed' : 'pending';
  }
}

export default async function PaymentResultPage({
  params,
  searchParams,
}: PaymentResultPageProps) {
  const { lang, result } = await params;
  const { orderid } = await searchParams;
  const locale = lang as Locale;

  if (!['success', 'failed', 'pending'].includes(result)) {
    notFound();
  }

  const trimmedOrderId = orderid?.trim() || undefined;

  const [dict, company, verifiedBooking] = await Promise.all([
    getDictionary(locale),
    getCompanySettings(),
    trimmedOrderId
      ? BookingService.getBookingByNumber(trimmedOrderId).catch(() => null)
      : Promise.resolve(null),
  ]);

  const effectiveResult = resolveVerifiedResult(
    result as PaymentResultState,
    verifiedBooking
  );

  const phoneHref = buildTelHref(company.phoneNumber);
  const emailHref = buildMailtoHref(company.email);
  const whatsappMessage = trimmedOrderId
    ? locale === 'ar'
      ? `مرحباً، أستفسر عن الحجز رقم ${trimmedOrderId}.`
      : `Hello, I am following up on booking reference ${trimmedOrderId}.`
    : undefined;
  const whatsappHref = buildWhatsAppUrl(company.whatsappNumber, whatsappMessage);
  const hasSupportContact = Boolean(phoneHref || emailHref || whatsappHref);

  const statusConfig = {
    success: {
      icon: CheckCircle2,
      iconWrapper: 'bg-success-soft text-success-soft-foreground',
      title: dict.payment.successTitle,
      message: dict.payment.successMessage,
    },
    failed: {
      icon: XCircle,
      iconWrapper: 'bg-destructive-soft text-destructive-soft-foreground',
      title: dict.payment.failedTitle,
      message: dict.payment.failedMessage,
    },
    pending: {
      icon: Clock,
      iconWrapper: 'bg-warning-soft text-warning-soft-foreground',
      title: dict.payment.pendingTitle,
      message: dict.payment.pendingMessage,
    },
  }[effectiveResult];

  const StatusIcon = statusConfig.icon;
  const dateLocale = locale === 'ar' ? 'ar-SA' : 'en-US';

  return (
    <div className="flex flex-col flex-1">
      <Section tone="subtle" spacing="lg" className="flex-1 flex items-center">
        <Container size="narrow" className="flex justify-center">
          <Card className="w-full max-w-lg text-center">
            <CardContent className="p-8 sm:p-10 space-y-6">
              <div
                className={`mx-auto flex size-20 items-center justify-center rounded-2xl ${statusConfig.iconWrapper}`}
              >
                <StatusIcon className="size-10" aria-hidden="true" />
              </div>

              <div className="space-y-2">
                <h1 className="font-heading text-2xl sm:text-3xl font-bold text-foreground">
                  {statusConfig.title}
                </h1>
                <p className="text-base leading-relaxed text-muted-foreground">
                  {statusConfig.message}
                </p>
              </div>

              {trimmedOrderId && (
                <div className="rounded-xl border border-border bg-surface-subtle p-4">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                    {dict.payment.reference}
                  </span>
                  <span
                    className="block text-xl font-mono font-bold tracking-wider text-primary"
                    dir="ltr"
                  >
                    {trimmedOrderId}
                  </span>
                </div>
              )}

              {effectiveResult === 'pending' && trimmedOrderId && (
                <PaymentStatusPoller orderId={trimmedOrderId} locale={locale} />
              )}

              {effectiveResult === 'success' && verifiedBooking && (
                <div className="rounded-xl border border-border/80 bg-surface-subtle/60 p-4 text-sm space-y-2 text-start">
                  {verifiedBooking.car && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">
                        {locale === 'ar' ? 'السيارة' : 'Vehicle'}
                      </span>
                      <span className="font-semibold text-foreground">
                        {verifiedBooking.car.brand} {verifiedBooking.car.model}{' '}
                        {verifiedBooking.car.year}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">
                      {dict.booking.pickupDate}
                    </span>
                    <span className="font-medium text-foreground tabular-nums">
                      {new Date(verifiedBooking.pickupDate).toLocaleDateString(
                        dateLocale,
                        { month: 'short', day: 'numeric', year: 'numeric' }
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">
                      {dict.booking.returnDate}
                    </span>
                    <span className="font-medium text-foreground tabular-nums">
                      {new Date(verifiedBooking.returnDate).toLocaleDateString(
                        dateLocale,
                        { month: 'short', day: 'numeric', year: 'numeric' }
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-2">
                    <span className="font-semibold text-foreground">
                      {dict.booking.expectedTotal}
                    </span>
                    <span className="font-bold text-primary tabular-nums">
                      {verifiedBooking.totalAmount.toLocaleString(dateLocale)}{' '}
                      {verifiedBooking.currency}
                    </span>
                  </div>
                </div>
              )}

              {hasSupportContact && (
                <div className="rounded-xl border border-border/80 bg-muted/30 p-4 space-y-2.5 text-sm">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {dict.footer.contactInfo}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
                    {phoneHref && company.phoneNumber && (
                      <a
                        href={phoneHref}
                        dir="ltr"
                        className="inline-flex items-center gap-1.5 font-medium text-primary hover:text-brand-accent transition-colors"
                      >
                        <Phone className="size-3.5" aria-hidden="true" />
                        <span>{company.phoneNumber}</span>
                      </a>
                    )}
                    {whatsappHref && company.whatsappNumber && (
                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        dir="ltr"
                        className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
                      >
                        <MessageCircle className="size-3.5" aria-hidden="true" />
                        <span>{company.whatsappNumber}</span>
                      </a>
                    )}
                    {emailHref && company.email && (
                      <a
                        href={emailHref}
                        dir="ltr"
                        className="inline-flex items-center gap-1.5 font-medium text-primary hover:text-brand-accent transition-colors break-all"
                      >
                        <Mail className="size-3.5" aria-hidden="true" />
                        <span>{company.email}</span>
                      </a>
                    )}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-3 pt-2">
                <Button asChild size="lg" className="w-full">
                  <Link href={`/${locale}`}>{dict.payment.returnHome}</Link>
                </Button>

                {effectiveResult === 'failed' && (
                  <Button asChild variant="outline" size="lg" className="w-full">
                    <Link href={`/${locale}/cars`}>{dict.payment.tryAgain}</Link>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </Container>
      </Section>

      <CTASection
        lang={locale}
        dict={dict}
        whatsappNumber={company.whatsappNumber}
      />
    </div>
  );
}
