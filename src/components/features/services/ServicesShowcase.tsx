import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CarFront,
  Check,
  MessageCircle,
  Wrench,
} from 'lucide-react';
import type { Dictionary, Locale } from '@/i18n';
import {
  buildWhatsAppUrl,
  getLocalizedBrandName,
  type CompanySettingsData,
} from '@/lib/company-settings-validation';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Container, Section } from '@/components/design-system';
import {
  BrakeServiceIcon,
  ChassisInspectionIcon,
  EngineDiagnosticsIcon,
  ExecutiveFleetIcon,
  RentalCoupeIcon,
  type AutomotiveIconProps,
} from './AutomotiveServiceIcons';

type BentoVariant = 'hero-wide' | 'compact' | 'tall-featured' | 'horizontal-wide';

interface BentoServiceItem {
  id: string;
  index: string;
  categoryLabel: string;
  variant: BentoVariant;
  icon: (props: AutomotiveIconProps) => React.JSX.Element;
  title: string;
  description: string;
  highlights: readonly string[];
  learnMoreHref: string;
  primaryAction: {
    label: string;
    href: string;
    external?: boolean;
    showWhatsAppIcon?: boolean;
  };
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

const variantGridClasses: Record<BentoVariant, string> = {
  'hero-wide': 'md:col-span-1 lg:col-span-7',
  compact: 'md:col-span-1 lg:col-span-5',
  'tall-featured': 'md:col-span-2 lg:col-span-5 lg:row-span-2',
  'horizontal-wide': 'md:col-span-1 lg:col-span-7',
};

const primaryCtaClasses =
  'pointer-events-auto relative z-20 inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#6c0f10] bg-[#6c0f10] px-4 text-xs sm:text-sm font-semibold text-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#841517] hover:bg-[#841517] hover:shadow-[0_10px_20px_-6px_rgba(108,15,16,0.45)] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:hover:translate-y-0';

interface BentoServiceCardProps {
  service: BentoServiceItem;
  learnMoreLabel: string;
  showHighlights: boolean;
  isRtl: boolean;
}

function BentoServiceCard({
  service,
  learnMoreLabel,
  showHighlights,
  isRtl,
}: BentoServiceCardProps) {
  const Icon = service.icon;
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const isFeatured =
    service.variant === 'hero-wide' || service.variant === 'tall-featured';
  const isHorizontal = service.variant === 'horizontal-wide';

  return (
    <article
      id={service.id}
      className={cn(
        'group relative isolate flex h-full flex-col overflow-hidden rounded-3xl border p-6 sm:p-7 lg:p-8 scroll-mt-24 cursor-pointer',
        'ring-1 ring-inset ring-white/75 dark:ring-white/5',
        'shadow-[var(--ds-shadow-card)] transition-all duration-300 ease-out',
        'hover:-translate-y-1.5 motion-reduce:hover:translate-y-0',
        'hover:border-brand-primary/50 hover:shadow-[0_18px_38px_-12px_rgba(13,16,18,0.13),0_0_24px_-4px_rgba(108,15,16,0.22)]',
        'dark:hover:shadow-[0_20px_42px_-12px_rgba(0,0,0,0.55),0_0_26px_-4px_rgba(232,106,108,0.26)]',
        isFeatured
          ? 'border-brand-primary/20 bg-gradient-to-br from-brand-primary-soft/75 via-card via-52% to-surface-subtle/90 dark:from-brand-primary-soft/40 dark:via-card dark:to-surface-subtle/65'
          : 'border-border/90 bg-gradient-to-br from-card via-card via-58% to-brand-primary-soft/35 dark:from-card dark:via-card dark:to-brand-primary-soft/20',
        variantGridClasses[service.variant]
      )}
    >
      {/* Full-card clickable overlay link */}
      <Link
        href={service.learnMoreHref}
        aria-label={`${service.title} — ${learnMoreLabel}`}
        className="absolute inset-0 z-10 rounded-3xl cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      />

      {/* Precision Crimson Top Specular Hairline */}
      <div
        className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-brand-primary/50 to-transparent opacity-45 transition-opacity duration-300 group-hover:opacity-100"
        aria-hidden="true"
      />

      {/* Soft Corner Radial Burgundy Spotlight */}
      <div
        className="pointer-events-none absolute -top-20 -end-20 -z-10 size-56 rounded-full bg-brand-primary/[0.055] blur-2xl transition-colors duration-500 group-hover:bg-brand-primary/[0.11]"
        aria-hidden="true"
      />

      {/* Architectural Automotive Watermark Silhouette */}
      <div
        className={cn(
          'pointer-events-none absolute -bottom-5 -end-4 -z-10 text-brand-primary/[0.045] dark:text-brand-primary/[0.075] transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:group-hover:scale-100',
          isRtl && '-scale-x-100 group-hover:-scale-x-105'
        )}
        aria-hidden="true"
      >
        <Icon
          className={cn(
            isFeatured ? 'size-36 sm:size-44' : 'size-28 sm:size-32'
          )}
        />
      </div>

      {/* Card Top Bar: Automotive Icon Badge + Category Pill */}
      <div className="pointer-events-none mb-5 flex items-start justify-between gap-3">
        <div className="inline-flex size-13 sm:size-14 shrink-0 items-center justify-center rounded-2xl border border-brand-primary/20 bg-brand-primary-soft text-brand-primary ring-1 ring-inset ring-white/60 dark:ring-white/5 shadow-2xs transition-all duration-300 group-hover:scale-105 group-hover:border-brand-primary group-hover:bg-brand-primary group-hover:text-brand-primary-foreground group-hover:ring-brand-primary group-hover:shadow-[0_10px_22px_-6px_rgba(108,15,16,0.42)] motion-reduce:group-hover:scale-100">
          <Icon className="size-6 sm:size-7" aria-hidden="true" />
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded-full border border-brand-primary/15 bg-brand-primary-soft/75 px-3 py-1 text-[11px] font-semibold tracking-wide text-brand-primary-soft-foreground">
            {service.categoryLabel}
          </span>
          <span
            dir="ltr"
            className="hidden sm:inline-flex font-mono text-xs font-semibold text-muted-foreground/55 transition-colors duration-300 group-hover:text-brand-primary/75"
            aria-hidden="true"
          >
            {service.index}
          </span>
        </div>
      </div>

      {/* Card Content Body (Adapted to Bento Cell Proportion) */}
      {isHorizontal ? (
        <div className="pointer-events-none mb-6 flex-1 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6 items-start">
          <div
            className={cn(
              'space-y-2.5',
              showHighlights && service.highlights.length > 0
                ? 'lg:col-span-6'
                : 'lg:col-span-12'
            )}
          >
            <h4 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-foreground transition-colors duration-200 group-hover:text-brand-primary">
              {service.title}
            </h4>
            <p className="text-sm sm:text-[15px] leading-relaxed text-muted-foreground">
              {service.description}
            </p>
          </div>

          {showHighlights && service.highlights.length > 0 ? (
            <ul className="lg:col-span-6 space-y-2 rounded-2xl border border-border/75 bg-background/70 dark:bg-surface-subtle/45 p-3.5 sm:p-4 backdrop-blur-2xs">
              {service.highlights.map((highlight) => (
                <li
                  key={highlight}
                  className="flex items-start gap-2.5 text-xs sm:text-[13px] font-medium text-foreground/90"
                >
                  <span
                    className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-primary/12 text-brand-primary"
                    aria-hidden="true"
                  >
                    <Check className="size-2.5 stroke-[2.75]" />
                  </span>
                  <span>{highlight}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : (
        <div className="pointer-events-none mb-6 flex flex-1 flex-col gap-4">
          <div className="space-y-2.5">
            <h4
              className={cn(
                'font-heading font-bold tracking-tight text-foreground transition-colors duration-200 group-hover:text-brand-primary',
                service.variant === 'hero-wide'
                  ? 'text-2xl sm:text-[1.65rem]'
                  : 'text-xl sm:text-2xl'
              )}
            >
              {service.title}
            </h4>
            <p
              className={cn(
                'text-sm sm:text-[15px] leading-relaxed text-muted-foreground',
                service.variant === 'hero-wide' && 'max-w-xl'
              )}
            >
              {service.description}
            </p>
          </div>

          {showHighlights && service.highlights.length > 0 ? (
            service.variant === 'hero-wide' ? (
              <ul className="grid grid-cols-1 gap-2.5 pt-1 lg:grid-cols-3">
                {service.highlights.map((highlight) => (
                  <li
                    key={highlight}
                    className="flex items-start gap-2 rounded-2xl border border-brand-primary/15 bg-background/80 dark:bg-surface-subtle/50 px-3.5 py-3 text-xs sm:text-[13px] font-medium text-foreground/90 shadow-2xs backdrop-blur-2xs"
                  >
                    <span
                      className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-primary/14 text-brand-primary"
                      aria-hidden="true"
                    >
                      <Check className="size-2.5 stroke-[2.75]" />
                    </span>
                    <span className="leading-snug">{highlight}</span>
                  </li>
                ))}
              </ul>
            ) : service.variant === 'tall-featured' ? (
              <ul className="space-y-2.5 pt-2">
                {service.highlights.map((highlight) => (
                  <li
                    key={highlight}
                    className="flex items-center gap-3 rounded-2xl border border-brand-primary/14 bg-background/85 dark:bg-surface-subtle/50 px-4 py-3 text-xs sm:text-sm font-medium text-foreground/90 shadow-2xs backdrop-blur-2xs"
                  >
                    <span
                      className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-primary/14 text-brand-primary"
                      aria-hidden="true"
                    >
                      <Check className="size-3 stroke-[2.75]" />
                    </span>
                    <span>{highlight}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="space-y-2 pt-1">
                {service.highlights.map((highlight) => (
                  <li
                    key={highlight}
                    className="flex items-start gap-2.5 text-xs sm:text-sm font-medium text-foreground/85"
                  >
                    <span
                      className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-primary/12 text-brand-primary"
                      aria-hidden="true"
                    >
                      <Check className="size-2.5 stroke-[2.75]" />
                    </span>
                    <span>{highlight}</span>
                  </li>
                ))}
              </ul>
            )
          ) : null}
        </div>
      )}

      {/* Uniform Card Footer: Secondary 'Learn More' Link + Solid Burgundy Primary CTA */}
      <div className="pointer-events-none mt-auto flex items-center justify-between gap-4 border-t border-border/70 pt-5">
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground/80 transition-colors duration-200 group-hover:text-brand-primary">
          <span className="underline-offset-4 group-hover:underline">
            {learnMoreLabel}
          </span>
          <ArrowIcon
            className={cn(
              'size-4 text-brand-primary transition-transform duration-300',
              isRtl
                ? 'group-hover:-translate-x-1'
                : 'group-hover:translate-x-1'
            )}
            aria-hidden="true"
          />
        </span>

        {service.primaryAction.external ? (
          <a
            href={service.primaryAction.href}
            target="_blank"
            rel="noopener noreferrer"
            className={primaryCtaClasses}
          >
            {service.primaryAction.showWhatsAppIcon ? (
              <MessageCircle className="size-3.5" aria-hidden="true" />
            ) : null}
            <span>{service.primaryAction.label}</span>
          </a>
        ) : (
          <Link
            href={service.primaryAction.href}
            className={primaryCtaClasses}
          >
            <span>{service.primaryAction.label}</span>
            <ArrowIcon className="size-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>
    </article>
  );
}

export function ServicesShowcase({
  lang,
  dict,
  company,
  tone = 'default',
  showViewAllAction = true,
  showWorkshopBanner = false,
  showHighlights = true,
  sectionId = 'services',
}: ServicesShowcaseProps) {
  const isRtl = lang === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const brandName = getLocalizedBrandName(company, lang);
  const workshopNumber =
    company.workshopWhatsappNumber || company.whatsappNumber;

  const mechanicalWaHref = buildWorkshopInquiryHref(
    lang,
    brandName,
    workshopNumber,
    dict.services.mechanicalTitle
  );
  const maintenanceWaHref = buildWorkshopInquiryHref(
    lang,
    brandName,
    workshopNumber,
    dict.services.maintenanceTitle
  );
  const inspectionWaHref = buildWorkshopInquiryHref(
    lang,
    brandName,
    workshopNumber,
    dict.services.inspectionTitle
  );

  const longTermContactHref = `/${lang}/contact?service=${encodeURIComponent(
    dict.services.longTermTitle
  )}`;
  const mechanicalContactHref = `/${lang}/contact?service=${encodeURIComponent(
    dict.services.mechanicalTitle
  )}`;
  const maintenanceContactHref = `/${lang}/contact?service=${encodeURIComponent(
    dict.services.maintenanceTitle
  )}`;
  const inspectionContactHref = `/${lang}/contact?service=${encodeURIComponent(
    dict.services.inspectionTitle
  )}`;

  const isHomePreview = !showWorkshopBanner;

  const rentalBentoServices: BentoServiceItem[] = [
    {
      id: 'short-term-hire',
      index: '01',
      categoryLabel: dict.services.rentalCategoryBadge,
      variant: 'hero-wide',
      icon: RentalCoupeIcon,
      title: dict.services.shortTermTitle,
      description: dict.services.shortTermDesc,
      highlights: dict.services.shortTermHighlights,
      learnMoreHref: isHomePreview
        ? `/${lang}/services#short-term-hire`
        : `/${lang}/cars`,
      primaryAction: {
        label: dict.services.bookNow,
        href: `/${lang}/cars`,
      },
    },
    {
      id: 'long-term-leasing',
      index: '02',
      categoryLabel: dict.services.rentalCategoryBadge,
      variant: 'compact',
      icon: ExecutiveFleetIcon,
      title: dict.services.longTermTitle,
      description: dict.services.longTermDesc,
      highlights: dict.services.longTermHighlights,
      learnMoreHref: isHomePreview
        ? `/${lang}/services#long-term-leasing`
        : longTermContactHref,
      primaryAction: {
        label: dict.services.bookNow,
        href: longTermContactHref,
      },
    },
  ];

  const workshopBentoServices: BentoServiceItem[] = [
    {
      id: 'mechanical-electrical',
      index: '03',
      categoryLabel: dict.services.workshopCategoryBadge,
      variant: 'tall-featured',
      icon: EngineDiagnosticsIcon,
      title: dict.services.mechanicalTitle,
      description: dict.services.mechanicalDesc,
      highlights: dict.services.mechanicalHighlights,
      learnMoreHref: isHomePreview
        ? `/${lang}/services#mechanical-electrical`
        : mechanicalContactHref,
      primaryAction: {
        label: dict.services.bookService,
        href: mechanicalWaHref ?? mechanicalContactHref,
        external: Boolean(mechanicalWaHref),
        showWhatsAppIcon: Boolean(mechanicalWaHref),
      },
    },
    {
      id: 'periodic-servicing',
      index: '04',
      categoryLabel: dict.services.workshopCategoryBadge,
      variant: 'horizontal-wide',
      icon: BrakeServiceIcon,
      title: dict.services.maintenanceTitle,
      description: dict.services.maintenanceDesc,
      highlights: dict.services.maintenanceHighlights,
      learnMoreHref: isHomePreview
        ? `/${lang}/services#periodic-servicing`
        : maintenanceContactHref,
      primaryAction: {
        label: dict.services.bookService,
        href: maintenanceWaHref ?? maintenanceContactHref,
        external: Boolean(maintenanceWaHref),
        showWhatsAppIcon: Boolean(maintenanceWaHref),
      },
    },
    {
      id: 'vehicle-inspection',
      index: '05',
      categoryLabel: dict.services.workshopCategoryBadge,
      variant: 'horizontal-wide',
      icon: ChassisInspectionIcon,
      title: dict.services.inspectionTitle,
      description: dict.services.inspectionDesc,
      highlights: dict.services.inspectionHighlights,
      learnMoreHref: isHomePreview
        ? `/${lang}/services#vehicle-inspection`
        : inspectionContactHref,
      primaryAction: {
        label: dict.services.bookService,
        href: inspectionWaHref ?? inspectionContactHref,
        external: Boolean(inspectionWaHref),
        showWhatsAppIcon: Boolean(inspectionWaHref),
      },
    },
  ];

  const workshopBannerHref = buildWorkshopInquiryHref(
    lang,
    brandName,
    workshopNumber,
    dict.services.workshopCategoryTitle
  );

  return (
    <Section
      id={sectionId}
      tone={tone}
      spacing="md"
      className="relative isolate overflow-hidden scroll-mt-20"
    >
      {/* Subtle Ambient Automotive Showroom Gradient Wash */}
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_55%_45%_at_12%_8%,rgba(108,15,16,0.055),transparent_70%),radial-gradient(ellipse_50%_45%_at_88%_92%,rgba(108,15,16,0.045),transparent_70%)] dark:bg-[radial-gradient(ellipse_55%_45%_at_12%_8%,rgba(232,106,108,0.08),transparent_70%),radial-gradient(ellipse_50%_45%_at_88%_92%,rgba(232,106,108,0.06),transparent_70%)]"
        aria-hidden="true"
      />

      <Container>
        {/* Header: Burgundy Eyebrow Pill + Main Heading with Top-Right 'View All Services' Alignment */}
        <div className="mb-10 md:mb-14 space-y-4">
          <Badge
            variant="accent"
            className="gap-2 px-3.5 py-1 text-xs font-semibold border-brand-primary/20 bg-brand-primary-soft text-brand-primary-soft-foreground shadow-2xs"
          >
            <span
              className="size-1.5 rounded-full bg-brand-primary"
              aria-hidden="true"
            />
            <span>{dict.services.eyebrow}</span>
          </Badge>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-heading text-3xl sm:text-4xl lg:text-[2.6rem] font-bold tracking-tight text-foreground leading-[1.12]">
              {dict.services.title}
            </h2>

            {showViewAllAction ? (
              <Button
                variant="outline"
                asChild
                className="group/viewall w-fit shrink-0 rounded-xl border-border/90 bg-card px-5 h-11 text-sm font-semibold text-foreground shadow-2xs transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-primary/45 hover:bg-brand-primary-soft/65 hover:text-brand-primary hover:shadow-[0_10px_24px_-8px_rgba(108,15,16,0.22)] motion-reduce:hover:translate-y-0"
              >
                <Link href={`/${lang}/services`}>
                  <span>{dict.services.viewAll}</span>
                  <ArrowIcon
                    className={cn(
                      'size-4 transition-transform duration-300',
                      isRtl
                        ? 'group-hover/viewall:-translate-x-1'
                        : 'group-hover/viewall:translate-x-1'
                    )}
                    aria-hidden="true"
                  />
                </Link>
              </Button>
            ) : null}
          </div>

          <p className="max-w-2xl text-base sm:text-lg leading-relaxed text-muted-foreground">
            {dict.services.subtitle}
          </p>
        </div>

        <div className="space-y-12 md:space-y-16">
          {/* Category 1: Car Rental & Leasing Services */}
          <div id="rental-leasing" className="scroll-mt-24 space-y-6">
            <div className="space-y-2 border-b border-border/80 pb-5">
              <Badge
                variant="secondary"
                className="gap-1.5 px-3 py-1 text-xs font-semibold border border-border/80"
              >
                <CarFront
                  className="size-3.5 text-brand-primary"
                  aria-hidden="true"
                />
                <span>{dict.services.rentalCategoryBadge}</span>
              </Badge>
              <h3 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                {dict.services.rentalCategoryTitle}
              </h3>
              <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-muted-foreground">
                {dict.services.rentalCategorySubtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-12 lg:gap-6">
              {rentalBentoServices.map((service) => (
                <BentoServiceCard
                  key={service.id}
                  service={service}
                  learnMoreLabel={dict.services.learnMore}
                  showHighlights={showHighlights}
                  isRtl={isRtl}
                />
              ))}
            </div>
          </div>

          {/* Category 2: Motor Vehicle Repair & Maintenance Workshop */}
          <div id="workshop" className="scroll-mt-24 space-y-6">
            <div className="space-y-2 border-b border-border/80 pb-5">
              <Badge
                variant="accent"
                className="gap-1.5 px-3 py-1 text-xs font-semibold border-brand-primary/20 bg-brand-primary-soft text-brand-primary-soft-foreground"
              >
                <Wrench className="size-3.5" aria-hidden="true" />
                <span>{dict.services.workshopCategoryBadge}</span>
              </Badge>
              <h3 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                {dict.services.workshopCategoryTitle}
              </h3>
              <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-muted-foreground">
                {dict.services.workshopCategorySubtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-12 lg:gap-6">
              {workshopBentoServices.map((service) => (
                <BentoServiceCard
                  key={service.id}
                  service={service}
                  learnMoreLabel={dict.services.learnMore}
                  showHighlights={showHighlights}
                  isRtl={isRtl}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Optional Direct Workshop WhatsApp Banner (Rendered on /services) */}
        {showWorkshopBanner && workshopBannerHref && workshopNumber ? (
          <div className="mt-10 lg:mt-12 relative overflow-hidden rounded-3xl border border-brand-primary/25 bg-gradient-to-br from-brand-primary-soft/80 via-card to-brand-primary-soft/45 p-6 sm:p-8 shadow-[var(--ds-shadow-card)] flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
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
        ) : null}
      </Container>
    </Section>
  );
}
