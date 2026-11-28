import Link from 'next/link';
import { ArrowLeft, ArrowRight, MessageCircle } from 'lucide-react';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n';
import { siteConfig } from '@/config/site';
import { getCompanySettings } from '@/lib/company-settings';
import {
  buildWhatsAppUrl,
  getLocalizedBrandName,
} from '@/lib/company-settings-validation';
import { Button } from '@/components/ui/button';
import { PageHero, CTASection } from '@/components/design-system';
import { ServicesShowcase } from '@/components/features/services/ServicesShowcase';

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
  const [dict, company] = await Promise.all([
    getDictionary(locale),
    getCompanySettings(),
  ]);
  const isRtl = locale === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const brandName = getLocalizedBrandName(company, locale);
  const workshopNumber = company.workshopWhatsappNumber || company.whatsappNumber;

  const workshopMessage =
    locale === 'ar'
      ? `مرحباً ${brandName}، أود حجز أو الاستفسار عن خدمة: ${dict.services.workshopCategoryTitle}. يرجى تزويدي بالمواعيد المتاحة والتفاصيل.`
      : `Hello ${brandName}, I would like to book or inquire about: ${dict.services.workshopCategoryTitle}. Please share available slots and details.`;
  const workshopWhatsAppHref = buildWhatsAppUrl(workshopNumber, workshopMessage);

  return (
    <div className="flex flex-col flex-1">
      <PageHero
        eyebrow={dict.services.eyebrow}
        title={dict.services.title}
        description={dict.services.subtitle}
        imageSrc={siteConfig.images.aboutHero}
        imageAlt={dict.services.title}
        actions={
          <>
            <Button variant="accent" size="lg" asChild>
              <Link href={`/${locale}/cars`}>
                <span>{dict.services.exploreFleet}</span>
                <ArrowIcon className="size-4" aria-hidden="true" />
              </Link>
            </Button>
            {workshopWhatsAppHref && (
              <Button
                variant="outline"
                size="lg"
                asChild
                className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:border-white/40 hover:text-white"
              >
                <a
                  href={workshopWhatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle className="size-4" aria-hidden="true" />
                  <span>{dict.services.workshopBannerCta}</span>
                </a>
              </Button>
            )}
          </>
        }
      />

      <ServicesShowcase
        lang={locale}
        dict={dict}
        company={company}
        tone="subtle"
        showWorkshopBanner
        showHighlights
      />

      <CTASection
        lang={locale}
        dict={dict}
        whatsappNumber={company.whatsappNumber}
      />
    </div>
  );
}
