import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CarFront } from 'lucide-react';
import { getDictionary, isValidLocale } from '@/i18n';
import type { Locale } from '@/i18n';
import { getCachedCategories, getCachedPublicCars } from '@/lib/cached-catalog';
import { CarCard } from '@/components/shared/CarCard';
import { CarFilters } from '@/components/features/cars/CarFilters';
import type {
  CarFilters as DomainCarFilters,
  CarSort,
  CarWithDetails,
} from '@/core/domain';
import { siteConfig } from '@/config/site';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Container,
  Section,
  PageHero,
  CTASection,
} from '@/components/design-system';

interface CarsPageProps {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export async function generateMetadata({ params }: CarsPageProps) {
  const { lang } = await params;
  const locale: Locale = lang === 'ar' ? 'ar' : 'en';
  const dict = await getDictionary(locale);
  return {
    title: dict.nav.cars,
    description: dict.cars.subtitle,
  };
}

export default async function CarsPage({ params, searchParams }: CarsPageProps) {
  const { lang } = await params;
  if (!isValidLocale(lang)) {
    notFound();
  }
  const locale = lang as Locale;
  const resolvedSearchParams = await searchParams;
  const dict = await getDictionary(locale);

  const categorySlug =
    typeof resolvedSearchParams.category === 'string'
      ? resolvedSearchParams.category
      : undefined;
  const transmission =
    typeof resolvedSearchParams.transmission === 'string'
      ? (resolvedSearchParams.transmission as DomainCarFilters['transmission'])
      : undefined;
  const fuelType =
    typeof resolvedSearchParams.fuelType === 'string'
      ? (resolvedSearchParams.fuelType as DomainCarFilters['fuelType'])
      : undefined;
  const search =
    typeof resolvedSearchParams.search === 'string'
      ? resolvedSearchParams.search
      : undefined;

  const sortParam =
    typeof resolvedSearchParams.sort === 'string'
      ? resolvedSearchParams.sort
      : undefined;

  const filters: DomainCarFilters = {
    categorySlug,
    transmission,
    fuelType,
    search,
  };

  let sort: CarSort | undefined;
  if (sortParam) {
    const [field, order] = sortParam.split('_');
    sort = { field: field as CarSort['field'], order: order as 'asc' | 'desc' };
  }

  const [cars, categories] = await Promise.all([
    getCachedPublicCars(filters, sort),
    getCachedCategories(),
  ]);

  return (
    <div className="flex flex-col flex-1">
      <PageHero
        eyebrow={dict.cars.eyebrow}
        title={dict.cars.title}
        description={dict.cars.subtitle}
        imageSrc={siteConfig.images.hero}
        imageAlt={dict.cars.title}
      />

      <Section tone="subtle" spacing="md">
        <Container>
          <div className="flex flex-col lg:flex-row gap-8 items-start">
            {/* Sidebar Filters */}
            <aside className="w-full lg:w-80 shrink-0 lg:sticky lg:top-24">
              <CarFilters categories={categories} dict={dict} lang={locale} />
            </aside>

            {/* Cars Grid */}
            <div className="w-full flex-1 min-w-0">
              <div className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
                <span className="font-medium">
                  <strong className="text-foreground tabular-nums">
                    {cars.length}
                  </strong>{' '}
                  {dict.cars.resultsCount}
                </span>
              </div>

              {cars.length > 0 ? (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                  {cars.map((car: CarWithDetails) => (
                    <CarCard key={car.id} car={car} dict={dict} lang={locale} />
                  ))}
                </div>
              ) : (
                <Card>
                  <CardContent className="py-16 text-center flex flex-col items-center gap-4">
                    <div className="flex size-14 items-center justify-center rounded-2xl bg-surface-subtle text-muted-foreground">
                      <CarFront className="size-7" aria-hidden="true" />
                    </div>
                    <div className="space-y-1.5 max-w-md">
                      <h2 className="font-heading text-xl font-bold text-foreground">
                        {dict.cars.noResults}
                      </h2>
                      <p className="text-sm text-muted-foreground">
                        {dict.cars.noResultsHint}
                      </p>
                    </div>
                    <Button variant="outline" asChild className="mt-2">
                      <Link href={`/${locale}/cars`}>
                        {dict.cars.clearFilters}
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </Container>
      </Section>

      <CTASection lang={locale} dict={dict} />
    </div>
  );
}
