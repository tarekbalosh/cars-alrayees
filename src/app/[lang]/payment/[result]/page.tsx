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
import { getCompanySettings } from '@/lib/company-settings';
import {
  buildMailtoHref,
  buildTelHref,
  buildWhatsAppUrl,
} from '@/lib/company-settings-validation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Container, Section, CTASection } from '@/components/design-system';

interface PaymentResultPageProps {
  params: Promise<{ lang: string; result: string }>;
  searchParams: Promise<{ orderid?: string; reason?: string }>;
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

  const [dict, company] = await Promise.all([
    getDictionary(locale),
    getCompanySettings(),
  ]);

  const phoneHref = buildTelHref(company.phoneNumber);
  const emailHref = buildMailtoHref(company.email);
  const whatsappMessage = orderid
    ? locale === 'ar'
      ? `مرحباً، أستفسر عن الحجز رقم ${orderid}.`
      : `Hello, I am following up on booking reference ${orderid}.`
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
  }[result as 'success' | 'failed' | 'pending'];

  const StatusIcon = statusConfig.icon;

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

              {orderid && (
                <div className="rounded-xl border border-border bg-surface-subtle p-4">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                    {dict.payment.reference}
                  </span>
                  <span
                    className="block text-xl font-mono font-bold tracking-wider text-primary"
                    dir="ltr"
                  >
                    {orderid}
                  </span>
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

                {result === 'failed' && (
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
