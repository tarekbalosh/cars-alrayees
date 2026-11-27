import { MapPin, Phone, Mail, Clock, MessageCircle } from 'lucide-react';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n';
import { siteConfig, getWhatsAppHref } from '@/config/site';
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
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = lang as Locale;
  const dict = await getDictionary(locale);

  const address =
    locale === 'ar'
      ? siteConfig.contact.address.fullAr
      : siteConfig.contact.address.fullEn;
  const businessHours =
    locale === 'ar'
      ? siteConfig.contact.businessHours.ar
      : siteConfig.contact.businessHours.en;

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
            <div className="lg:col-span-5">
              <Card>
                <CardHeader>
                  <CardTitle className="text-2xl">
                    {dict.contact.infoTitle}
                  </CardTitle>
                  <CardDescription>{dict.contact.infoSubtitle}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <MapPin className="size-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-heading text-sm font-bold text-foreground mb-1">
                        {dict.contact.location}
                      </h3>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {address}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Phone className="size-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-heading text-sm font-bold text-foreground mb-1">
                        {dict.contact.phone}
                      </h3>
                      <a
                        href={siteConfig.contact.phoneHref}
                        dir="ltr"
                        className="inline-block text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        {siteConfig.contact.phoneDisplay}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Mail className="size-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-heading text-sm font-bold text-foreground mb-1">
                        {dict.contact.email}
                      </h3>
                      <a
                        href={siteConfig.contact.emailHref}
                        dir="ltr"
                        className="inline-block text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        {siteConfig.contact.email}
                      </a>
                    </div>
                  </div>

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

                  <div className="pt-4 border-t border-border">
                    <Button variant="accent" size="lg" asChild className="w-full">
                      <a
                        href={getWhatsAppHref()}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <MessageCircle className="size-4" aria-hidden="true" />
                        <span>{dict.contact.whatsapp}</span>
                      </a>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Contact Form */}
            <div className="lg:col-span-7">
              <ContactForm dict={dict} />
            </div>
          </div>
        </Container>
      </Section>

      <CTASection lang={locale} dict={dict} />
    </div>
  );
}
