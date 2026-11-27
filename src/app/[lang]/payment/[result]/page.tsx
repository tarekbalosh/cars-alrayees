import { notFound } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, XCircle, Clock } from 'lucide-react';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n';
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

  const dict = await getDictionary(locale);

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

      <CTASection lang={locale} dict={dict} />
    </div>
  );
}
