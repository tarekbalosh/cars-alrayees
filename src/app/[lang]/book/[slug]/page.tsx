import { notFound } from 'next/navigation';
import Image from 'next/image';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n';
import { CarService } from '@/core/services';
import { siteConfig } from '@/config/site';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Container,
  Section,
  PageHero,
  CTASection,
} from '@/components/design-system';
import { BookingForm } from './BookingForm';

interface BookPageProps {
  params: Promise<{ lang: string; slug: string }>;
  searchParams: Promise<{ days?: string }>;
}

export async function generateMetadata({ params }: BookPageProps) {
  const { lang, slug } = await params;
  const dict = await getDictionary(lang as Locale);
  const car = await CarService.getCarBySlug(slug);
  return {
    title: car
      ? `${dict.booking.title} - ${car.brand} ${car.model}`
      : dict.booking.title,
    description: dict.booking.subtitle,
  };
}

export default async function BookPage({ params, searchParams }: BookPageProps) {
  const { lang, slug } = await params;
  const { days } = await searchParams;
  const locale = lang as Locale;

  const dict = await getDictionary(locale);
  const car = await CarService.getCarBySlug(slug);

  if (!car || !car.pricing) {
    notFound();
  }

  const parsedDays = days ? parseInt(days, 10) : 1;
  const initialDays = Number.isNaN(parsedDays) || parsedDays < 1 ? 1 : parsedDays;
  const primaryImage =
    car.images?.find((img) => img.isPrimary) || car.images?.[0];
  const imageUrl = primaryImage?.url || siteConfig.images.carFallback;

  return (
    <div className="flex flex-col flex-1">
      <PageHero
        compact
        eyebrow={dict.booking.eyebrow}
        title={dict.booking.title}
        description={dict.booking.subtitle}
        backLink={{
          href: `/${locale}/cars/${slug}`,
          label: `${car.brand} ${car.model}`,
          lang: locale,
        }}
      />

      <Section tone="subtle" spacing="md">
        <Container size="narrow">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
            {/* Booking Form */}
            <div className="lg:col-span-7">
              <Card>
                <CardHeader className="border-b border-border">
                  <CardTitle className="text-xl">
                    {dict.booking.renterDetails}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <BookingForm
                    carId={car.id}
                    initialDays={initialDays}
                    pricing={car.pricing}
                    lang={locale}
                    dict={dict}
                  />
                </CardContent>
              </Card>
            </div>

            {/* Summary */}
            <div className="lg:col-span-5 lg:sticky lg:top-24">
              <Card>
                <CardHeader className="border-b border-border">
                  <CardTitle className="text-xl">
                    {dict.booking.summary}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="relative size-20 rounded-xl overflow-hidden shrink-0 border border-border bg-surface-subtle">
                      <Image
                        src={imageUrl}
                        alt={`${car.brand} ${car.model}`}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-heading text-lg font-bold text-foreground truncate">
                        {car.brand} {car.model}
                      </h3>
                      <p className="text-sm text-muted-foreground tabular-nums">
                        {car.year}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 border-t border-border pt-4 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">
                        {dict.booking.dailyRate}
                      </span>
                      <span className="font-semibold text-foreground tabular-nums">
                        {Number(car.pricing.dailyRate).toLocaleString()}{' '}
                        {dict.common.currency}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">
                        {dict.booking.securityDeposit}
                      </span>
                      <span className="font-semibold text-foreground tabular-nums">
                        {Number(car.pricing.securityDeposit).toLocaleString()}{' '}
                        {dict.common.currency}
                      </span>
                    </div>

                    <div className="mt-4 rounded-xl border border-primary/15 bg-primary/5 p-4 flex flex-col gap-1">
                      <span className="font-heading text-sm font-bold text-primary">
                        {dict.booking.expectedTotal}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {dict.booking.totalNote}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </Container>
      </Section>

      <CTASection lang={locale} dict={dict} />
    </div>
  );
}
