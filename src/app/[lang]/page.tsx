import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowLeft,
  CarFront,
  BadgeDollarSign,
  Wrench,
  CalendarCheck,
  CheckCircle2,
} from 'lucide-react';
import { notFound } from 'next/navigation';
import { getDictionary, isValidLocale } from '@/i18n';
import type { Locale } from '@/i18n';
import { siteConfig } from '@/config/site';
import { getCompanySettings } from '@/lib/company-settings';
import { Hero } from '@/components/features/home/Hero';
import { ServicesShowcase } from '@/components/features/services/ServicesShowcase';
import { CarCard } from '@/components/shared/CarCard';
import { getCachedFeaturedCars } from '@/lib/cached-catalog';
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
  if (!isValidLocale(lang)) {
    notFound();
  }
  const locale = lang as Locale;
  const [dict, featuredCars, company] = await Promise.all([
    getDictionary(locale),
    getCachedFeaturedCars(4),
    getCompanySettings(),
  ]);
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
      icon: Wrench,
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

      {/* Our Services Section (Rental & Leasing + Repair & Maintenance Workshop) */}
      <ServicesShowcase
        lang={locale}
        dict={dict}
        company={company}
        tone="default"
        showViewAllAction
        showHighlights
      />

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

      {/* About Us Overview Section */}
      <Section id="about" tone="default" spacing="md" className="scroll-mt-20">
        <Container>
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14 items-center">
            <div className="lg:col-span-7 space-y-6">
              <SectionHeading
                eyebrow={dict.about.eyebrow}
                title={dict.about.storyTitle}
                className="mb-4"
              />
              <p className="text-base sm:text-lg leading-relaxed text-foreground/90">
                {dict.about.description}
              </p>
              <p className="text-base leading-relaxed text-muted-foreground">
                {dict.about.storyExtra}
              </p>

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {dict.about.highlights.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2.5 rounded-xl border border-border bg-surface-subtle px-4 py-3 text-sm font-semibold text-foreground"
                  >
                    <CheckCircle2
                      className="size-4 text-brand-accent shrink-0"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Button variant="default" size="lg" asChild>
                  <Link href={`/${locale}/about`}>
                    <span>{dict.about.learnMore}</span>
                    <ArrowIcon className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button variant="outline" size="lg" asChild>
                  <Link href={`/${locale}/services`}>
                    <span>{dict.services.viewAll}</span>
                  </Link>
                </Button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative overflow-hidden rounded-3xl border border-border bg-surface-subtle shadow-[var(--ds-shadow-elevated)]">
                <div className="relative aspect-[4/3] w-full">
                  <Image
                    src={siteConfig.images.aboutStory}
                    alt={dict.about.storyTitle}
                    fill
                    sizes="(max-width: 1024px) 100vw, 42vw"
                    className="object-cover"
                  />
                </div>
                <div
                  className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-black/5 rounded-3xl"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
        </Container>
      </Section>

      {/* Why Choose Us Section */}
      <Section tone="subtle" spacing="md">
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
      <CTASection
        lang={locale}
        dict={dict}
        whatsappNumber={company.whatsappNumber}
      />
    </div>
  );
}
