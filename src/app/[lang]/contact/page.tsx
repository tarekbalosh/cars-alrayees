import {
  MapPin,
  Phone,
  Mail,
  Clock,
  MessageCircle,
  Wrench,
  ExternalLink,
} from 'lucide-react';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n';
import { siteConfig } from '@/config/site';
import { getCompanySettings } from '@/lib/company-settings';
import {
  buildGoogleMapsEmbedUrl,
  buildGoogleMapsHref,
  buildMailtoHref,
  buildTelHref,
  buildWhatsAppUrl,
  getLocalizedAddress,
  getLocalizedBrandName,
  getLocalizedBusinessHours,
} from '@/lib/company-settings-validation';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import {
  Container,
  Section,
  PageHero,
  CTASection,
} from '@/components/design-system';
import { ContactForm } from '@/components/features/contact/ContactForm';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const dict = await getDictionary(lang as Locale);
  return {
    title: dict.nav.contact,
    description: dict.contact.subtitle,
  };
}

export default async function ContactPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ service?: string }>;
}) {
  const { lang } = await params;
  const { service } = await searchParams;
  const locale = lang as Locale;
  const [dict, company] = await Promise.all([
    getDictionary(locale),
    getCompanySettings(),
  ]);
  const initialSubject = typeof service === 'string' ? service : '';

  const brandName = getLocalizedBrandName(company, locale);
  const address = getLocalizedAddress(company, locale);
  const businessHours = getLocalizedBusinessHours(company, locale);
  const phoneHref = buildTelHref(company.phoneNumber);
  const emailHref = buildMailtoHref(company.email);
  const customerWaHref = buildWhatsAppUrl(company.whatsappNumber);
  const workshopWaHref = buildWhatsAppUrl(company.workshopWhatsappNumber);
  const showSeparateWorkshopWa =
    Boolean(workshopWaHref && company.workshopWhatsappNumber) &&
    company.workshopWhatsappNumber !== company.whatsappNumber;
  const mapsHref = buildGoogleMapsHref(company);
  const mapsEmbedUrl = buildGoogleMapsEmbedUrl(company);

  const infoSubtitle =
    locale === 'ar'
      ? `يمكنك الوصول إلى ${brandName} مباشرة عبر القنوات التالية.`
      : `Reach ${brandName} directly through any of the channels below.`;

  return (
    <div className="flex flex-col flex-1">
      <PageHero
        eyebrow={dict.contact.eyebrow}
        title={dict.contact.title}
        description={dict.contact.subtitle}
        imageSrc={siteConfig.images.aboutHero}
        imageAlt={dict.contact.title}
      />

      <Section tone="subtle" spacing="md">
        <Container>
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
            {/* Contact Information */}
            <div className="lg:col-span-5 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-2xl">
                    {dict.contact.infoTitle}
                  </CardTitle>
                  <CardDescription>{infoSubtitle}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {address && (
                    <div className="flex items-start gap-4">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <MapPin className="size-5" aria-hidden="true" />
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="font-heading text-sm font-bold text-foreground">
                          {dict.contact.location}
                        </h3>
                        {mapsHref ? (
                          <a
                            href={mapsHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            dir="ltr"
                            className="block text-sm leading-relaxed text-muted-foreground hover:text-primary underline-offset-4 hover:underline transition-colors"
                          >
                            {address}
                          </a>
                        ) : (
                          <p dir="ltr" className="text-sm leading-relaxed text-muted-foreground">
                            {address}
                          </p>
                        )}
                        {mapsHref && (
                          <a
                            href={mapsHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-brand-accent transition-colors"
                          >
                            <span>
                              {locale === 'ar'
                                ? 'عرض على خرائط Google'
                                : 'Open in Google Maps'}
                            </span>
                            <ExternalLink className="size-3.5" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </div>
                  )}

                  {phoneHref && company.phoneNumber && (
                    <div className="flex items-start gap-4">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Phone className="size-5" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="font-heading text-sm font-bold text-foreground mb-1">
                          {dict.contact.phone}
                        </h3>
                        <a
                          href={phoneHref}
                          dir="ltr"
                          className="inline-block text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                        >
                          {company.phoneNumber}
                        </a>
                      </div>
                    </div>
                  )}

                  {customerWaHref && company.whatsappNumber && (
                    <div className="flex items-start gap-4">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                        <MessageCircle className="size-5" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="font-heading text-sm font-bold text-foreground mb-1">
                          {dict.cta.whatsapp}
                        </h3>
                        <a
                          href={customerWaHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          dir="ltr"
                          className="inline-block text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                        >
                          {company.whatsappNumber}
                        </a>
                      </div>
                    </div>
                  )}

                  {showSeparateWorkshopWa && workshopWaHref && company.workshopWhatsappNumber && (
                    <div className="flex items-start gap-4">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-accent-soft text-brand-accent-soft-foreground">
                        <Wrench className="size-5" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="font-heading text-sm font-bold text-foreground mb-1">
                          {dict.contact.workshopWhatsapp}
                        </h3>
                        <a
                          href={workshopWaHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          dir="ltr"
                          className="inline-block text-sm font-medium text-muted-foreground hover:text-brand-accent transition-colors"
                        >
                          {company.workshopWhatsappNumber}
                        </a>
                      </div>
                    </div>
                  )}

                  {emailHref && company.email && (
                    <div className="flex items-start gap-4">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Mail className="size-5" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="font-heading text-sm font-bold text-foreground mb-1">
                          {dict.contact.email}
                        </h3>
                        <a
                          href={emailHref}
                          dir="ltr"
                          className="inline-block text-sm font-medium text-muted-foreground hover:text-primary transition-colors break-all"
                        >
                          {company.email}
                        </a>
                      </div>
                    </div>
                  )}

                  {businessHours.length > 0 && (
                    <div className="flex items-start gap-4">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Clock className="size-5" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="font-heading text-sm font-bold text-foreground mb-1">
                          {dict.contact.businessHours}
                        </h3>
                        <div className="space-y-1 text-sm text-muted-foreground">
                          {businessHours.map((line) => (
                            <p key={line}>{line}</p>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {customerWaHref && (
                    <div className="pt-4 border-t border-border">
                      <Button variant="accent" size="lg" asChild className="w-full">
                        <a
                          href={customerWaHref}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MessageCircle className="size-4" aria-hidden="true" />
                          <span>{dict.contact.whatsapp}</span>
                        </a>
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Lightweight Map Embed when lat/lng coordinates are configured (no heavy JS libs) */}
              {mapsEmbedUrl && (
                <Card className="overflow-hidden">
                  <div className="aspect-[16/10] w-full bg-muted">
                    <iframe
                      title={`${brandName} - ${dict.contact.location}`}
                      src={mapsEmbedUrl}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      className="h-full w-full border-0"
                    />
                  </div>
                </Card>
              )}
            </div>

            {/* Contact Form */}
            <div className="lg:col-span-7">
              <ContactForm dict={dict} initialSubject={initialSubject} />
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
