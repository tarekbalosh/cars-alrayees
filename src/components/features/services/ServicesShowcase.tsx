import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CalendarRange,
  CarFront,
  CheckCircle2,
  ClipboardCheck,
  MessageCircle,
  Settings,
  Wrench,
} from 'lucide-react';
import type { Dictionary, Locale } from '@/i18n';
import {
  buildWhatsAppUrl,
  getLocalizedBrandName,
  type CompanySettingsData,
} from '@/lib/company-settings-validation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import {
  Container,
  Section,
  SectionHeading,
} from '@/components/design-system';

interface ServiceItem {
  id: string;
  icon: LucideIcon;
  title: string;
  description: string;
  highlights: readonly string[];
  ctaLabel: string;
  href: string;
  external?: boolean;
}

interface ServicesShowcaseProps {
  lang: Locale;
  dict: Dictionary;
  company: Pick<
    CompanySettingsData,
    'brandNameEn' | 'brandNameAr' | 'whatsappNumber' | 'workshopWhatsappNumber'
  >;
  tone?: 'default' | 'subtle';
  showViewAllAction?: boolean;
  showWorkshopBanner?: boolean;
  showHighlights?: boolean;
  sectionId?: string;
}

function buildWorkshopInquiryHref(
  lang: Locale,
  brandName: string,
  phone: string | null | undefined,
  serviceTitle: string
): string | null {
  const message =
    lang === 'ar'
      ? `مرحباً ${brandName}، أود حجز أو الاستفسار عن خدمة: ${serviceTitle}. يرجى تزويدي بالمواعيد المتاحة والتفاصيل.`
      : `Hello ${brandName}, I would like to book or inquire about: ${serviceTitle}. Please share available slots and details.`;
  return buildWhatsAppUrl(phone, message);
}

export function ServicesShowcase({
  lang,
  dict,
  company,
  tone = 'default',
  showViewAllAction = false,
  showWorkshopBanner = false,
  showHighlights = true,
  sectionId = 'services',
}: ServicesShowcaseProps) {
  const isRtl = lang === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const brandName = getLocalizedBrandName(company, lang);
  const workshopNumber =
    company.workshopWhatsappNumber || company.whatsappNumber;

  const rentalServices: ServiceItem[] = [
    {
      id: 'short-term-hire',
      icon: CalendarDays,
      title: dict.services.shortTermTitle,
      description: dict.services.shortTermDesc,
      highlights: dict.services.shortTermHighlights,
      ctaLabel: dict.services.exploreFleet,
      href: `/${lang}/cars`,
    },
    {
      id: 'long-term-leasing',
      icon: CalendarRange,
      title: dict.services.longTermTitle,
      description: dict.services.longTermDesc,
      highlights: dict.services.longTermHighlights,
      ctaLabel: dict.services.requestLease,
      href: `/${lang}/contact?service=${encodeURIComponent(dict.services.longTermTitle)}`,
    },
  ];

  const workshopServices: ServiceItem[] = [
    {
      id: 'mechanical-electrical',
      icon: Wrench,
      title: dict.services.mechanicalTitle,
      description: dict.services.mechanicalDesc,
      highlights: dict.services.mechanicalHighlights,
      ctaLabel: dict.services.bookService,
      href:
        buildWorkshopInquiryHref(
          lang,
          brandName,
          workshopNumber,
          dict.services.mechanicalTitle
        ) ?? `/${lang}/contact?service=${encodeURIComponent(dict.services.mechanicalTitle)}`,
      external: Boolean(workshopNumber),
    },
    {
      id: 'periodic-servicing',
      icon: Settings,
      title: dict.services.maintenanceTitle,
      description: dict.services.maintenanceDesc,
      highlights: dict.services.maintenanceHighlights,
      ctaLabel: dict.services.bookService,
      href:
        buildWorkshopInquiryHref(
          lang,
          brandName,
          workshopNumber,
          dict.services.maintenanceTitle
        ) ?? `/${lang}/contact?service=${encodeURIComponent(dict.services.maintenanceTitle)}`,
      external: Boolean(workshopNumber),
    },
    {
      id: 'vehicle-inspection',
      icon: ClipboardCheck,
      title: dict.services.inspectionTitle,
      description: dict.services.inspectionDesc,
      highlights: dict.services.inspectionHighlights,
      ctaLabel: dict.services.bookService,
      href:
        buildWorkshopInquiryHref(
          lang,
          brandName,
          workshopNumber,
          dict.services.inspectionTitle
        ) ?? `/${lang}/contact?service=${encodeURIComponent(dict.services.inspectionTitle)}`,
      external: Boolean(workshopNumber),
    },
  ];

  const workshopBannerHref = buildWorkshopInquiryHref(
    lang,
    brandName,
    workshopNumber,
    dict.services.workshopCategoryTitle
  );

  return (
    <Section id={sectionId} tone={tone} spacing="md" className="scroll-mt-20">
      <Container>
        <SectionHeading
          eyebrow={dict.services.eyebrow}
          title={dict.services.title}
          description={dict.services.subtitle}
          action={
            showViewAllAction ? (
              <Button variant="outline" asChild className="hidden sm:inline-flex">
                <Link href={`/${lang}/services`}>
                  <span>{dict.services.viewAll}</span>
                  <ArrowIcon className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            ) : undefined
          }
        />

        <div className="space-y-12 md:space-y-14">
          {/* Category A: Car Rental & Leasing Services */}
          <div id="rental-leasing" className="scroll-mt-24 space-y-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-4">
              <div className="space-y-1.5">
                <Badge variant="secondary" className="gap-1.5 px-3 py-1">
                  <CarFront className="size-3.5 text-primary" aria-hidden="true" />
                  <span>{dict.services.rentalCategoryBadge}</span>
                </Badge>
                <h3 className="font-heading text-xl sm:text-2xl font-bold text-foreground">
                  {dict.services.rentalCategoryTitle}
                </h3>
                <p className="text-sm sm:text-base text-muted-foreground max-w-2xl">
                  {dict.services.rentalCategorySubtitle}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {rentalServices.map((service) => {
                const Icon = service.icon;
                return (
                  <Card
                    key={service.id}
                    className="h-full transition-all duration-200 hover:border-primary/35 hover:shadow-[var(--ds-shadow-card-hover)]"
                  >
                    <CardContent className="flex flex-col gap-4 flex-1">
                      <div className="inline-flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Icon className="size-6" aria-hidden="true" />
                      </div>

                      <div className="space-y-2">
                        <h4 className="font-heading text-xl font-bold text-foreground">
                          {service.title}
                        </h4>
                        <p className="text-sm sm:text-base leading-relaxed text-muted-foreground">
                          {service.description}
                        </p>
                      </div>

                      {showHighlights && service.highlights.length > 0 && (
                        <ul className="mt-1 space-y-2 pt-2">
                          {service.highlights.map((highlight) => (
                            <li
                              key={highlight}
                              className="flex items-start gap-2.5 text-sm text-foreground/85"
                            >
                              <CheckCircle2
                                className="size-4 text-primary shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                              <span>{highlight}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </CardContent>

                    <CardFooter className="bg-surface-subtle/50 border-t border-border/70 py-4">
                      <Button variant="default" size="default" asChild className="w-full sm:w-auto">
                        <Link href={service.href}>
                          <span>{service.ctaLabel}</span>
                          <ArrowIcon className="size-4" aria-hidden="true" />
                        </Link>
                      </Button>
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Category B: Motor Vehicle Repair & Maintenance Workshop */}
          <div id="workshop" className="scroll-mt-24 space-y-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-4">
              <div className="space-y-1.5">
                <Badge variant="accent" className="gap-1.5 px-3 py-1">
                  <Wrench className="size-3.5" aria-hidden="true" />
                  <span>{dict.services.workshopCategoryBadge}</span>
                </Badge>
                <h3 className="font-heading text-xl sm:text-2xl font-bold text-foreground">
                  {dict.services.workshopCategoryTitle}
                </h3>
                <p className="text-sm sm:text-base text-muted-foreground max-w-2xl">
                  {dict.services.workshopCategorySubtitle}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {workshopServices.map((service) => {
                const Icon = service.icon;
                return (
                  <Card
                    key={service.id}
                    className="h-full transition-all duration-200 hover:border-brand-accent/40 hover:shadow-[var(--ds-shadow-card-hover)]"
                  >
                    <CardContent className="flex flex-col gap-4 flex-1">
                      <div className="inline-flex size-12 items-center justify-center rounded-xl bg-brand-accent-soft text-brand-accent-soft-foreground">
                        <Icon className="size-6" aria-hidden="true" />
                      </div>

                      <div className="space-y-2">
                        <h4 className="font-heading text-xl font-bold text-foreground">
                          {service.title}
                        </h4>
                        <p className="text-sm sm:text-base leading-relaxed text-muted-foreground">
                          {service.description}
                        </p>
                      </div>

                      {showHighlights && service.highlights.length > 0 && (
                        <ul className="mt-1 space-y-2 pt-2">
                          {service.highlights.map((highlight) => (
                            <li
                              key={highlight}
                              className="flex items-start gap-2.5 text-sm text-foreground/85"
                            >
                              <CheckCircle2
                                className="size-4 text-brand-accent shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                              <span>{highlight}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </CardContent>

                    <CardFooter className="bg-surface-subtle/50 border-t border-border/70 py-4">
                      <Button variant="accent" size="default" asChild className="w-full">
                        {service.external ? (
                          <a
                            href={service.href}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <MessageCircle className="size-4" aria-hidden="true" />
                            <span>{service.ctaLabel}</span>
                          </a>
                        ) : (
                          <Link href={service.href}>
                            <span>{service.ctaLabel}</span>
                            <ArrowIcon className="size-4" aria-hidden="true" />
                          </Link>
                        )}
                      </Button>
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Optional Direct Workshop WhatsApp Banner */}
          {showWorkshopBanner && workshopBannerHref && workshopNumber && (
            <div className="rounded-2xl border border-brand-accent/25 bg-brand-accent-soft/45 p-6 sm:p-8 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-2 max-w-2xl">
                <Badge variant="accent" className="px-3 py-1">
                  {dict.services.workshopBannerEyebrow}
                </Badge>
                <h3 className="font-heading text-xl sm:text-2xl font-bold text-foreground">
                  {dict.services.workshopBannerTitle}
                </h3>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                  {dict.services.workshopBannerDesc}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                <Button variant="accent" size="lg" asChild>
                  <a
                    href={workshopBannerHref}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle className="size-4" aria-hidden="true" />
                    <span>{dict.services.workshopBannerCta}</span>
                    <span dir="ltr" className="opacity-90 font-normal">
                      ({workshopNumber})
                    </span>
                  </a>
                </Button>
              </div>
            </div>
          )}
        </div>

        {showViewAllAction && (
          <div className="mt-8 flex justify-center sm:hidden">
            <Button variant="outline" size="lg" asChild className="w-full">
              <Link href={`/${lang}/services`}>
                <span>{dict.services.viewAll}</span>
                <ArrowIcon className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        )}
      </Container>
    </Section>
  );
}
