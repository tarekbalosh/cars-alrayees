import { notFound } from 'next/navigation';
import { Users, Briefcase, Fuel, Settings, Check } from 'lucide-react';
import { getDictionary, isValidLocale } from '@/i18n';
import type { Locale } from '@/i18n';
import { getCachedCarBySlug } from '@/lib/cached-catalog';
import { CarGallery } from '@/components/features/cars/CarGallery';
import { CarBookingWidget } from '@/components/features/cars/CarBookingWidget';
import { Badge } from '@/components/ui/badge';
import { TRANSMISSION_LABELS, FUEL_TYPE_LABELS } from '@/lib/constants';
import { siteConfig } from '@/config/site';
import { getCompanySettings } from '@/lib/company-settings';
import { getLocalizedBrandName } from '@/lib/company-settings-validation';
import {
  Container,
  Section,
  PageHero,
  CTASection,
} from '@/components/design-system';

interface CarDetailsPageProps {
  params: Promise<{ lang: string; slug: string }>;
}

export async function generateMetadata({ params }: CarDetailsPageProps) {
  const { lang, slug } = await params;
  const locale: Locale = lang === 'ar' ? 'ar' : 'en';
  const [car, company] = await Promise.all([
    getCachedCarBySlug(slug),
    getCompanySettings(),
  ]);

  if (!car) {
    return { title: 'Not Found' };
  }

  const title = `${car.brand} ${car.model} ${car.year}`;
  const description = locale === 'ar' ? car.descriptionAr : car.descriptionEn;
  const imageUrl =
    car.images?.find((img) => img.isPrimary)?.url || car.images?.[0]?.url;

  return {
    title,
    description: description.substring(0, 160),
    openGraph: {
      title,
      description: description.substring(0, 160),
      images: imageUrl
        ? [{ url: imageUrl }]
        : [
            {
              url: siteConfig.brand.logo.ogImage,
              width: 1200,
              height: 630,
              alt: getLocalizedBrandName(company, locale),
            },
          ],
    },
  };
}

export default async function CarDetailsPage({ params }: CarDetailsPageProps) {
  const { lang, slug } = await params;
  if (!isValidLocale(lang)) {
    notFound();
  }
  const locale = lang as Locale;
  const [dict, car, company] = await Promise.all([
    getDictionary(locale),
    getCachedCarBySlug(slug),
    getCompanySettings(),
  ]);

  if (!car) {
    notFound();
  }

  const transmissionLabel = TRANSMISSION_LABELS[locale][car.transmission];
  const fuelTypeLabel = FUEL_TYPE_LABELS[locale][car.fuelType];
  const description = locale === 'ar' ? car.descriptionAr : car.descriptionEn;
  const categoryName =
    locale === 'ar' ? car.category?.nameAr : car.category?.nameEn;

  const t = {
    currency: dict.common.currency,
    perDay: dict.cars.perDay,
    securityDeposit: dict.carDetails.securityDeposit,
    inquireWhatsApp: dict.carDetails.inquireWhatsApp,
    bookNow: dict.carDetails.bookNow,
    rentalDuration: dict.carDetails.rentalDuration,
    totalPrice: dict.carDetails.totalPrice,
    daily: dict.carDetails.daily,
    weekly: dict.carDetails.weekly,
    monthly: dict.carDetails.monthly,
    forOneDay: dict.carDetails.forOneDay,
    forSevenDays: dict.carDetails.forSevenDays,
    forThirtyDays: dict.carDetails.forThirtyDays,
    savePrefix: dict.carDetails.savePrefix,
    quickDurationLabel: dict.carDetails.quickDurationLabel,
    pricingOptionsLabel: dict.carDetails.pricingOptionsLabel,
  };

  const specs = [
    { icon: Users, label: `${car.seats} ${dict.carDetails.seats}` },
    { icon: Briefcase, label: `${car.luggageCapacity} ${dict.carDetails.luggage}` },
    { icon: Settings, label: transmissionLabel },
    { icon: Fuel, label: fuelTypeLabel },
  ];

  return (
    <div className="flex flex-col flex-1">
      <PageHero
        compact
        eyebrow={categoryName}
        title={`${car.brand} ${car.model}`}
        description={`${car.year}`}
        backLink={{
          href: `/${locale}/cars`,
          label: dict.carDetails.backToFleet,
          lang: locale,
        }}
      />

      <Section tone="default" spacing="md">
        <Container>
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
            {/* Gallery */}
            <div className="lg:col-span-6">
              <CarGallery
                carId={car.id}
                images={car.images || []}
                carTitle={`${car.brand} ${car.model} ${car.year}`}
                lang={locale}
              />
            </div>

            {/* Details & Booking */}
            <div className="lg:col-span-6 space-y-6">
              <div className="flex flex-wrap items-center gap-2.5">
                {categoryName && <Badge variant="secondary">{categoryName}</Badge>}
                <Badge variant={car.isAvailable ? 'success' : 'destructive'}>
                  {car.isAvailable ? dict.cars.available : dict.cars.unavailable}
                </Badge>
                <Badge variant="outline" className="tabular-nums">
                  {car.year}
                </Badge>
              </div>

              <p className="text-base leading-relaxed text-muted-foreground">
                {description}
              </p>

              {/* Specifications */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-5 border-y border-border">
                {specs.map((spec) => {
                  const Icon = spec.icon;
                  return (
                    <div
                      key={spec.label}
                      className="flex flex-col items-center text-center gap-2 rounded-xl border border-border/60 bg-surface-subtle p-3.5"
                    >
                      <Icon className="size-5 text-primary" aria-hidden="true" />
                      <span className="text-xs sm:text-sm font-semibold text-foreground">
                        {spec.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Features */}
              {car.features.length > 0 && (
                <div className="space-y-3">
                  <h2 className="font-heading text-lg font-bold text-foreground">
                    {dict.carDetails.features}
                  </h2>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {car.features.map((feature, idx) => (
                      <li
                        key={idx}
                        className="flex items-center gap-2.5 text-sm text-muted-foreground"
                      >
                        <Check
                          className="size-4 text-brand-accent shrink-0"
                          aria-hidden="true"
                        />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <CarBookingWidget
                pricing={car.pricing}
                carBrand={car.brand}
                carModel={car.model}
                carSlug={slug}
                whatsappNumber={company.whatsappNumber ?? ''}
                t={t}
                lang={locale}
                isAvailable={car.isAvailable}
              />
            </div>
          </div>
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
