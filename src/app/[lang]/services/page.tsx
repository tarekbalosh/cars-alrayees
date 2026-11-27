import Link from 'next/link';
import {
  CalendarDays,
  CalendarRange,
  Clock,
  Plane,
  UserCheck,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n';
import { siteConfig } from '@/config/site';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Container,
  Section,
  SectionHeading,
  PageHero,
  CTASection,
} from '@/components/design-system';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const dict = await getDictionary(lang as Locale);
  return {
    title: dict.nav.services,
    description: dict.services.subtitle,
  };
}

export default async function ServicesPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = lang as Locale;
  const dict = await getDictionary(locale);
  const isRtl = locale === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const services = [
    {
      icon: CalendarDays,
      title: dict.services.daily,
      description: dict.services.dailyDesc,
      href: `/${locale}/cars`,
      actionLabel: dict.services.exploreFleet,
    },
    {
      icon: CalendarRange,
      title: dict.services.weekly,
      description: dict.services.weeklyDesc,
      href: `/${locale}/cars`,
      actionLabel: dict.services.exploreFleet,
    },
    {
      icon: Clock,
      title: dict.services.monthly,
      description: dict.services.monthlyDesc,
      href: `/${locale}/cars`,
      actionLabel: dict.services.exploreFleet,
    },
    {
      icon: Plane,
      title: dict.services.airport,
      description: dict.services.airportDesc,
      href: `/${locale}/contact`,
      actionLabel: dict.services.inquireService,
    },
    {
      icon: UserCheck,
      title: dict.services.chauffeur,
      description: dict.services.chauffeurDesc,
      href: `/${locale}/contact`,
      actionLabel: dict.services.inquireService,
    },
  ];

  return (
    <div className="flex flex-col flex-1">
      <PageHero
        eyebrow={dict.services.eyebrow}
        title={dict.services.title}
        description={dict.services.subtitle}
        imageSrc={siteConfig.images.aboutHero}
        imageAlt={dict.services.title}
      />

      <Section tone="subtle" spacing="md">
        <Container>
          <SectionHeading
            align="center"
            eyebrow={dict.services.eyebrow}
            title={dict.services.title}
            description={dict.services.subtitle}
          />

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => {
              const Icon = service.icon;
              return (
                <Card
                  key={service.title}
                  className="h-full transition-shadow duration-200 hover:shadow-[var(--ds-shadow-card-hover)]"
                >
                  <CardContent className="flex flex-col gap-4 flex-1">
                    <div className="inline-flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="size-6" aria-hidden="true" />
                    </div>
                    <h3 className="font-heading text-xl font-bold text-foreground">
                      {service.title}
                    </h3>
                    <p className="text-sm sm:text-base leading-relaxed text-muted-foreground">
                      {service.description}
                    </p>
                  </CardContent>
                  <CardFooter className="bg-transparent border-t border-border/60 pt-4">
                    <Button variant="ghost" size="sm" asChild className="px-0 text-primary hover:bg-transparent hover:text-brand-accent">
                      <Link href={service.href}>
                        <span>{service.actionLabel}</span>
                        <ArrowIcon className="size-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        </Container>
      </Section>

      <CTASection lang={locale} dict={dict} />
    </div>
  );
}
