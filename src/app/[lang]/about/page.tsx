import Image from 'next/image';
import Link from 'next/link';
import {
  Target,
  Eye,
  CarFront,
  BadgeDollarSign,
  Wrench,
  CalendarCheck,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n';
import { siteConfig } from '@/config/site';
import { getCompanySettings } from '@/lib/company-settings';
import {
  getLocalizedBrandName,
  getLocalizedShortDescription,
} from '@/lib/company-settings-validation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Container,
  Section,
  SectionHeading,
  PageHero,
  StatCard,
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
    title: dict.nav.about,
    description: dict.about.description,
  };
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = lang as Locale;
  const [dict, company] = await Promise.all([
    getDictionary(locale),
    getCompanySettings(),
  ]);
  const isRtl = locale === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const brandName = getLocalizedBrandName(company, locale);
  const aboutEyebrow = locale === 'ar' ? `عن ${brandName}` : `About ${brandName}`;
  const whyUsEyebrow =
    locale === 'ar' ? `لماذا تختار ${brandName}` : `Why Choose ${brandName}`;
  const aboutLeadDescription =
    getLocalizedShortDescription(company, locale) || dict.about.description;

  const whyUsFeatures = [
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

  const storyHighlights = dict.about.highlights;

  return (
    <div className="flex flex-col flex-1">
      {/* 1. Unified Page Hero */}
      <PageHero
        eyebrow={aboutEyebrow}
        title={dict.about.title}
        description={dict.about.subtitle}
        imageSrc={siteConfig.images.aboutHero}
        imageAlt={dict.about.title}
        actions={
          <>
            <Button variant="accent" size="lg" asChild>
              <Link href={`/${locale}/cars`}>
                <span>{dict.cta.browseVehicles}</span>
                <ArrowIcon className="size-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button
              variant="outline"
              size="lg"
              asChild
              className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:border-white/40 hover:text-white"
            >
              <Link href={`/${locale}/contact`}>{dict.cta.contactUs}</Link>
            </Button>
          </>
        }
      />

      {/* 2. Who We Are (Two-column narrative + visual) */}
      <Section tone="default" spacing="md">
        <Container>
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14 items-center">
            <div className="lg:col-span-7 space-y-6">
              <SectionHeading
                eyebrow={aboutEyebrow}
                title={dict.about.storyTitle}
                className="mb-4"
              />
              <p className="text-base sm:text-lg leading-relaxed text-foreground/90">
                {aboutLeadDescription}
              </p>
              <p className="text-base leading-relaxed text-muted-foreground">
                {dict.about.storyExtra}
              </p>

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {storyHighlights.map((item) => (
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

      {/* 3. By the Numbers (Placeholder figures read from src/config/site.ts) */}
      <Section tone="subtle" spacing="md">
        <Container>
          <SectionHeading
            align="center"
            eyebrow={dict.about.statsEyebrow}
            title={dict.about.statsTitle}
            description={dict.about.statsSubtitle}
          />
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {siteConfig.aboutStats.map((stat) => (
              <StatCard
                key={stat.id}
                value={stat.numericValue}
                suffix={stat.suffix}
                icon={stat.icon}
                label={locale === 'ar' ? stat.label.ar : stat.label.en}
                description={
                  locale === 'ar' ? stat.description.ar : stat.description.en
                }
              />
            ))}
          </div>
        </Container>
      </Section>

      {/* 4. Mission & Vision (Side-by-side cards with icons) */}
      <Section tone="default" spacing="md">
        <Container>
          <SectionHeading
            align="center"
            eyebrow={dict.about.purposeEyebrow}
            title={dict.about.purposeTitle}
          />
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
            <Card className="h-full border-border bg-card transition-shadow duration-200 hover:shadow-[var(--ds-shadow-card-hover)]">
              <CardContent className="flex flex-col h-full gap-4">
                <div className="inline-flex size-12 items-center justify-center rounded-xl bg-brand-ink text-brand-primary-on-dark">
                  <Target className="size-6" aria-hidden="true" />
                </div>
                <h3 className="font-heading text-2xl font-bold text-foreground">
                  {dict.about.missionTitle}
                </h3>
                <p className="text-base leading-relaxed text-muted-foreground">
                  {dict.about.missionDesc}
                </p>
              </CardContent>
            </Card>

            <Card className="h-full border-border bg-card transition-shadow duration-200 hover:shadow-[var(--ds-shadow-card-hover)]">
              <CardContent className="flex flex-col h-full gap-4">
                <div className="inline-flex size-12 items-center justify-center rounded-xl bg-brand-accent-soft text-brand-accent-soft-foreground">
                  <Eye className="size-6" aria-hidden="true" />
                </div>
                <h3 className="font-heading text-2xl font-bold text-foreground">
                  {dict.about.visionTitle}
                </h3>
                <p className="text-base leading-relaxed text-muted-foreground">
                  {dict.about.visionDesc}
                </p>
              </CardContent>
            </Card>
          </div>
        </Container>
      </Section>

      {/* 5. Why Choose Us (Real platform features only) */}
      <Section tone="subtle" spacing="md">
        <Container>
          <SectionHeading
            align="center"
            eyebrow={whyUsEyebrow}
            title={dict.whyUs.title}
            description={dict.about.whyUsSubtitle}
          />
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {whyUsFeatures.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card
                  key={feature.title}
                  className="h-full transition-shadow duration-200 hover:shadow-[var(--ds-shadow-card-hover)]"
                >
                  <CardContent className="flex flex-col h-full gap-3.5">
                    <div className="inline-flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="size-6" aria-hidden="true" />
                    </div>
                    <h3 className="font-heading text-lg font-bold text-foreground">
                      {feature.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </Container>
      </Section>

      {/* 6. Unified CTA Section */}
      <CTASection
        lang={locale}
        dict={dict}
        whatsappNumber={company.whatsappNumber}
      />
    </div>
  );
}
