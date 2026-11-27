import Link from 'next/link';
import {
  ArrowRight,
  ArrowLeft,
  CarFront,
  BadgeDollarSign,
  Headphones,
  CalendarCheck,
} from 'lucide-react';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n';
import { Hero } from '@/components/features/home/Hero';
import { CarCard } from '@/components/shared/CarCard';
import { CarService } from '@/core/services';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Container,
  Section,
  SectionHeading,
  CTASection,
} from '@/components/design-system';

export default async function Home({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = lang as Locale;
  const dict = await getDictionary(locale);

  const featuredCars = await CarService.getFeaturedCars();
  const isRtl = locale === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const whyUsItems = [
    {
      icon: CarFront,
      title: dict.whyUs.quality,
      description: dict.whyUs.qualityDesc,
    },
    {
      icon: BadgeDollarSign,
      title: dict.whyUs.prices,
      description: dict.whyUs.pricesDesc,
    },
    {
      icon: Headphones,
      title: dict.whyUs.support,
      description: dict.whyUs.supportDesc,
    },
    {
      icon: CalendarCheck,
      title: dict.whyUs.flexible,
      description: dict.whyUs.flexibleDesc,
    },
  ];

  return (
    <div className="flex flex-col flex-1">
      <Hero dict={dict} lang={locale} />

      {/* Featured Cars Section */}
      <Section tone="subtle" spacing="md">
        <Container>
          <SectionHeading
            eyebrow={dict.cars.eyebrow}
            title={dict.cars.featured}
            description={dict.cars.subtitle}
            action={
              <Button variant="outline" asChild className="hidden sm:inline-flex">
                <Link href={`/${locale}/cars`}>
                  <span>{dict.cars.viewAll}</span>
                  <ArrowIcon className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            }
          />

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {featuredCars.slice(0, 4).map((car) => (
              <CarCard key={car.id} car={car} dict={dict} lang={locale} />
            ))}
          </div>

          <div className="mt-8 flex justify-center sm:hidden">
            <Button variant="outline" size="lg" asChild className="w-full">
              <Link href={`/${locale}/cars`}>
                <span>{dict.cars.viewAll}</span>
                <ArrowIcon className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </Container>
      </Section>

      {/* Why Choose Us Section */}
      <Section tone="default" spacing="md">
        <Container>
          <SectionHeading
            align="center"
            eyebrow={dict.about.whyUsEyebrow}
            title={dict.whyUs.title}
            description={dict.whyUs.subtitle}
          />

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {whyUsItems.map((item) => {
              const Icon = item.icon;
              return (
                <Card
                  key={item.title}
                  className="h-full transition-shadow duration-200 hover:shadow-[var(--ds-shadow-card-hover)]"
                >
                  <CardContent className="flex flex-col h-full gap-3.5">
                    <div className="inline-flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="size-6" aria-hidden="true" />
                    </div>
                    <h3 className="font-heading text-lg font-bold text-foreground">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </Container>
      </Section>

      {/* Unified CTA Section */}
      <CTASection lang={locale} dict={dict} />
    </div>
  );
}
