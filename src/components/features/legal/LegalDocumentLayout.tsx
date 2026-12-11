import Image from 'next/image';
import Link from 'next/link';
import {
  AlertTriangle,
  Building2,
  Calendar,
  ExternalLink,
  FileCheck2,
  FileText,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import type { Dictionary, Locale } from '@/i18n';
import { siteConfig } from '@/config/site';
import {
  assertOrWarnLegalConfig,
  getLegalRoutes,
  isTodoValue,
  legalConfig,
} from '@/config/legal';
import type { ResolvedLegalCompany } from '@/lib/company-settings';
import {
  buildMailtoHref,
  buildWhatsAppUrl,
} from '@/lib/company-settings-validation';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Container, PageHero, Section } from '@/components/design-system';

export interface LegalSectionItem {
  id: string;
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  note?: string;
}

interface LegalDocumentLayoutProps {
  lang: Locale;
  dict: Dictionary;
  company: ResolvedLegalCompany;
  activePage: 'refund-policy' | 'terms' | 'privacy';
  title: string;
  subtitle: string;
  sections: LegalSectionItem[];
}

const INLINE_EMAIL_REGEX = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;

function renderTextWithMailtoLinks(text: string) {
  const parts = text.split(INLINE_EMAIL_REGEX);
  if (parts.length === 1) return text;
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <a
        key={idx}
        href={`mailto:${part}`}
        dir="ltr"
        className="font-medium text-primary hover:text-brand-accent underline-offset-4 hover:underline transition-colors"
      >
        {part}
      </a>
    ) : (
      part
    )
  );
}

function ConfigValue({
  value,
  dir,
}: {
  value: string;
  dir?: 'ltr' | 'rtl';
}) {
  if (isTodoValue(value)) {
    return (
      <span className="inline-flex items-center rounded-md border border-warning/35 bg-warning-soft px-2 py-0.5 font-mono text-xs font-semibold text-warning-soft-foreground">
        {value}
      </span>
    );
  }
  return <span dir={dir}>{value}</span>;
}

export function LegalDocumentLayout({
  lang,
  dict,
  company,
  activePage,
  title,
  subtitle,
  sections,
}: LegalDocumentLayoutProps) {
  const unresolvedTodos = assertOrWarnLegalConfig(company);
  const routes = getLegalRoutes(lang);
  const lastUpdated =
    lang === 'ar' ? legalConfig.lastUpdated.ar : legalConfig.lastUpdated.en;
  const brandName =
    lang === 'ar' ? company.brandNameAr : company.brandNameEn;
  const address =
    lang === 'ar' ? company.addressAr : company.addressEn;
  const emailHref = buildMailtoHref(company.email);
  const whatsappHref = buildWhatsAppUrl(company.whatsappDisplay);
  const workshopHref = buildWhatsAppUrl(company.workshopWhatsappNumber);
  const showSeparateWorkshop =
    Boolean(workshopHref && company.workshopWhatsappDisplay) &&
    company.workshopWhatsappDisplay !== company.whatsappDisplay;

  const policyLinks = [
    {
      key: 'refund-policy' as const,
      href: routes.refundPolicy,
      label: dict.footer.refundPolicy,
    },
    {
      key: 'terms' as const,
      href: routes.terms,
      label: dict.footer.termsOfService,
    },
    {
      key: 'privacy' as const,
      href: routes.privacy,
      label: dict.footer.privacyPolicy,
    },
  ];

  return (
    <div className="flex flex-col flex-1">
      <PageHero
        compact
        eyebrow={dict.legal.eyebrow}
        title={title}
        description={subtitle}
        actions={
          <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
            <Badge variant="dark" className="gap-1.5 px-3 py-1">
              <Calendar className="size-3.5" aria-hidden="true" />
              <span>
                {dict.legal.lastUpdated}: {lastUpdated}
              </span>
            </Badge>
            <Badge variant="dark" className="gap-1.5 px-3 py-1">
              <FileCheck2 className="size-3.5" aria-hidden="true" />
              <span>
                {dict.legal.version}: <span dir="ltr">{company.policyVersion}</span>
              </span>
            </Badge>
          </div>
        }
      />

      <Section tone="subtle" spacing="md">
        <Container>
          {unresolvedTodos.length > 0 && process.env.NODE_ENV !== 'production' && (
            <div
              role="note"
              className="mb-8 flex items-start gap-3 rounded-2xl border border-warning/35 bg-warning-soft px-5 py-4 text-sm text-warning-soft-foreground"
            >
              <AlertTriangle className="size-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-heading font-bold">
                  {dict.legal.templateNoticeTitle}
                </p>
                <p className="leading-relaxed opacity-90">
                  {dict.legal.templateNoticeBody}
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
            {/* Sidebar Navigation (TOC + Related Policies) */}
            <aside className="lg:col-span-4 xl:col-span-3 space-y-6 lg:sticky lg:top-24">
              <Card>
                <CardHeader className="border-b border-border pb-4">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <FileText className="size-4 text-primary" aria-hidden="true" />
                    <span>{dict.legal.onThisPage}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-2">
                  <nav aria-label={dict.legal.onThisPage}>
                    <ol className="space-y-2 text-sm">
                      {sections.map((section, idx) => (
                        <li key={section.id}>
                          <a
                            href={`#${section.id}`}
                            className="flex items-start gap-2 rounded-lg px-2 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-primary"
                          >
                            <span className="font-mono text-xs font-semibold text-brand-accent mt-0.5 tabular-nums">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="leading-snug">{section.heading}</span>
                          </a>
                        </li>
                      ))}
                    </ol>
                  </nav>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="border-b border-border pb-4">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
                    <span>{dict.legal.relatedPolicies}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-2">
                  <ul className="space-y-1.5 text-sm">
                    {policyLinks.map((item) => {
                      const isCurrent = item.key === activePage;
                      return (
                        <li key={item.key}>
                          <Link
                            href={item.href}
                            aria-current={isCurrent ? 'page' : undefined}
                            className={
                              isCurrent
                                ? 'block rounded-lg bg-primary/10 px-3 py-2 font-semibold text-primary'
                                : 'block rounded-lg px-3 py-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'
                            }
                          >
                            {item.label}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </CardContent>
              </Card>
            </aside>

            {/* Main Legal Document Body */}
            <article className="lg:col-span-8 xl:col-span-9 space-y-6">
              <Card>
                <CardContent className="p-6 sm:p-8 md:p-10 space-y-10">
                  {sections.map((section, idx) => (
                    <section
                      key={section.id}
                      id={section.id}
                      className="scroll-mt-24 space-y-4 border-b border-border/70 pb-8 last:border-b-0 last:pb-0"
                    >
                      <h2 className="font-heading text-xl sm:text-2xl font-bold text-foreground flex items-baseline gap-2.5">
                        <span className="font-mono text-sm font-bold text-brand-accent tabular-nums">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <span>{section.heading}</span>
                      </h2>

                      {section.paragraphs?.map((paragraph, pIndex) => (
                        <p
                          key={pIndex}
                          className="text-sm sm:text-base leading-relaxed text-foreground/85"
                        >
                          {renderTextWithMailtoLinks(paragraph)}
                        </p>
                      ))}

                      {section.bullets && section.bullets.length > 0 && (
                        <ul className="space-y-2.5 ps-5 list-disc marker:text-brand-accent text-sm sm:text-base leading-relaxed text-foreground/85">
                          {section.bullets.map((bullet, bIndex) => (
                            <li key={bIndex}>{renderTextWithMailtoLinks(bullet)}</li>
                          ))}
                        </ul>
                      )}

                      {section.note && (
                        <div className="rounded-xl border border-primary/15 bg-surface-subtle px-4 py-3 text-sm leading-relaxed text-muted-foreground">
                          {renderTextWithMailtoLinks(section.note)}
                        </div>
                      )}
                    </section>
                  ))}
                </CardContent>
              </Card>

              {/* Single-source Company & Contact Information Card */}
              <Card id="company-contact" className="scroll-mt-24">
                <CardHeader className="border-b border-border pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                      <Building2 className="size-5 text-primary" aria-hidden="true" />
                      <span>{dict.legal.companyDetailsTitle}</span>
                    </CardTitle>
                    <Image
                      src={siteConfig.brand.logo.src}
                      alt={siteConfig.brand.logo.alt}
                      width={siteConfig.brand.logo.width}
                      height={siteConfig.brand.logo.height}
                      className="h-14 w-auto object-contain print:h-16"
                    />
                  </div>
                </CardHeader>
                <CardContent className="pt-2">
                  <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
                    <div className="space-y-1">
                      <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {dict.legal.legalNameLabel}
                      </dt>
                      <dd className="font-medium text-foreground">
                        <ConfigValue value={company.legalName} />
                      </dd>
                    </div>

                    <div className="space-y-1">
                      <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {dict.legal.brandNameLabel}
                      </dt>
                      <dd className="font-medium text-foreground">{brandName}</dd>
                    </div>

                    <div className="space-y-1">
                      <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {dict.legal.ssmLabel}
                      </dt>
                      <dd className="font-medium text-foreground">
                        <ConfigValue value={company.ssmNumber} dir="ltr" />
                      </dd>
                    </div>

                    <div className="space-y-1">
                      <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {dict.legal.currencyLabel}
                      </dt>
                      <dd className="font-medium text-foreground" dir="ltr">
                        {company.currency}
                      </dd>
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                        <MapPin className="size-3.5 text-brand-accent" aria-hidden="true" />
                        <span>{dict.legal.addressLabel}</span>
                      </dt>
                      <dd className="font-medium text-foreground leading-relaxed">
                        {!isTodoValue(address) && company.googleMapsHref ? (
                          <a
                            href={company.googleMapsHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            dir="ltr"
                            className="inline-flex items-center gap-1.5 font-medium text-primary hover:text-brand-accent underline-offset-4 hover:underline transition-colors"
                          >
                            <span>{address}</span>
                            <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                          </a>
                        ) : (
                          <ConfigValue value={address} dir="ltr" />
                        )}
                      </dd>
                    </div>

                    {emailHref && company.email && (
                      <div className="space-y-1">
                        <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                          <Mail className="size-3.5 text-brand-accent" aria-hidden="true" />
                          <span>{dict.legal.emailLabel}</span>
                        </dt>
                        <dd>
                          <a
                            href={emailHref}
                            dir="ltr"
                            className="font-medium text-primary hover:text-brand-accent transition-colors break-all"
                          >
                            {company.email}
                          </a>
                        </dd>
                      </div>
                    )}

                    {company.phoneHref && company.phoneDisplay && (
                      <div className="space-y-1">
                        <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                          <Phone className="size-3.5 text-brand-accent" aria-hidden="true" />
                          <span>{dict.legal.phoneLabel}</span>
                        </dt>
                        <dd>
                          <a
                            href={company.phoneHref}
                            dir="ltr"
                            className="font-medium text-primary hover:text-brand-accent transition-colors"
                          >
                            {company.phoneDisplay}
                          </a>
                        </dd>
                      </div>
                    )}

                    {whatsappHref && company.whatsappDisplay && (
                      <div className="space-y-1">
                        <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                          <MessageCircle className="size-3.5 text-brand-accent" aria-hidden="true" />
                          <span>{dict.cta.whatsapp}</span>
                        </dt>
                        <dd>
                          <a
                            href={whatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            dir="ltr"
                            className="font-medium text-primary hover:text-brand-accent transition-colors"
                          >
                            {company.whatsappDisplay}
                          </a>
                        </dd>
                      </div>
                    )}

                    {showSeparateWorkshop && workshopHref && company.workshopWhatsappDisplay && (
                      <div className="space-y-1 sm:col-span-2">
                        <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                          <Wrench className="size-3.5 text-brand-accent" aria-hidden="true" />
                          <span>{dict.legal.workshopLabel}</span>
                        </dt>
                        <dd>
                          <a
                            href={workshopHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            dir="ltr"
                            className="font-medium text-primary hover:text-brand-accent transition-colors"
                          >
                            {company.workshopWhatsappDisplay}
                          </a>
                        </dd>
                      </div>
                    )}
                  </dl>
                </CardContent>
              </Card>
            </article>
          </div>
        </Container>
      </Section>
    </div>
  );
}
