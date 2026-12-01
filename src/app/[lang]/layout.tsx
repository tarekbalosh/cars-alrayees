import type { Metadata } from 'next';
import {
  Montserrat,
  Plus_Jakarta_Sans,
  Cairo,
  IBM_Plex_Sans_Arabic,
  Geist_Mono,
} from 'next/font/google';
import '../globals.css';
import { isValidLocale, type Locale } from '@/i18n/config';
import { notFound } from 'next/navigation';
import { SITE_URL } from '@/lib/constants';
import { siteConfig } from '@/config/site';
import { getCompanySettings } from '@/lib/company-settings';
import {
  buildGoogleMapsHref,
  getActiveSocialLinks,
  getLocalizedAddress,
  getLocalizedBrandName,
  getLocalizedBusinessHours,
  getLocalizedShortDescription,
} from '@/lib/company-settings-validation';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { SiteShell } from '@/components/layout/SiteShell';
import { getDictionary } from '@/i18n';

const enHeading = Montserrat({
  variable: '--font-en-heading',
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  display: 'swap',
});

const enSans = Plus_Jakarta_Sans({
  variable: '--font-en-sans',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const arHeading = Cairo({
  variable: '--font-ar-heading',
  subsets: ['arabic'],
  weight: ['600', '700', '800'],
  display: 'swap',
});

const arSans = IBM_Plex_Sans_Arabic({
  variable: '--font-ar-sans',
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
  display: 'swap',
});

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const locale: Locale = lang === 'ar' ? 'ar' : 'en';
  const company = await getCompanySettings();
  const siteName = getLocalizedBrandName(company, locale);
  const description =
    getLocalizedShortDescription(company, locale) ||
    (locale === 'ar'
      ? `${siteName} — مركزك المتكامل لتأجير السيارات وصيانة المركبات في ماليزيا.`
      : `${siteName} — full-service automotive hub in Malaysia offering car rental, leasing, and certified vehicle maintenance workshop services.`);

  return {
    title: {
      template: `%s | ${siteName}`,
      default: siteName,
    },
    description,
    metadataBase: new URL(SITE_URL),
    icons: company.faviconUrl
      ? {
          icon: company.faviconUrl,
        }
      : undefined,
    alternates: {
      languages: {
        'en-US': '/en',
        'ar-SA': '/ar',
      },
    },
    openGraph: {
      title: siteName,
      description,
      url: SITE_URL,
      siteName,
      locale: locale === 'ar' ? 'ar_SA' : 'en_US',
      type: 'website',
      images: [
        {
          url: siteConfig.brand.logo.ogImage,
          width: 1200,
          height: 630,
          alt: siteName,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: siteName,
      description,
      images: [siteConfig.brand.logo.ogImage],
    },
  };
}

export const dynamic = 'force-dynamic';

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;

  if (!isValidLocale(lang)) {
    notFound();
  }

  const locale = lang as Locale;
  const dir = locale === 'ar' ? 'rtl' : 'ltr';
  const [dict, company] = await Promise.all([
    getDictionary(locale),
    getCompanySettings(),
  ]);

  const brandName = getLocalizedBrandName(company, locale);
  const shortDescription = getLocalizedShortDescription(company, locale);
  const localizedAddress = getLocalizedAddress(company, locale);
  const businessHours = getLocalizedBusinessHours(company, locale);
  const socialLinks = getActiveSocialLinks(company);
  const mapsHref = buildGoogleMapsHref(company);
  const logoAbsUrl = company.logoUrl
    ? company.logoUrl.startsWith('http')
      ? company.logoUrl
      : `${SITE_URL}${company.logoUrl}`
    : `${SITE_URL}${siteConfig.brand.logo.src}`;

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'AutoRental',
    name: brandName,
    ...(company.legalName ? { legalName: company.legalName } : {}),
    ...(shortDescription ? { description: shortDescription } : {}),
    url: `${SITE_URL}/${locale}`,
    logo: logoAbsUrl,
    ...(company.phoneNumber ? { telephone: company.phoneNumber } : {}),
    ...(company.email ? { email: company.email } : {}),
    ...(localizedAddress || company.city || company.country
      ? {
          address: {
            '@type': 'PostalAddress',
            ...(localizedAddress ? { streetAddress: localizedAddress } : {}),
            ...(company.city ? { addressLocality: company.city } : {}),
            ...(company.state ? { addressRegion: company.state } : {}),
            ...(company.country ? { addressCountry: company.country } : {}),
          },
        }
      : {}),
    ...(typeof company.latitude === 'number' && typeof company.longitude === 'number'
      ? {
          geo: {
            '@type': 'GeoCoordinates',
            latitude: company.latitude,
            longitude: company.longitude,
          },
        }
      : {}),
    ...(mapsHref ? { hasMap: mapsHref } : {}),
    ...(businessHours.length > 0 ? { openingHours: businessHours } : {}),
    ...(socialLinks.length > 0 ? { sameAs: socialLinks.map((s) => s.url) } : {}),
  };

  const fontVars = [
    enHeading.variable,
    enSans.variable,
    arHeading.variable,
    arSans.variable,
    geistMono.variable,
  ].join(' ');

  return (
    <html
      lang={locale}
      dir={dir}
      data-scroll-behavior="smooth"
      className={fontVars}
      suppressHydrationWarning
    >
      <body className="font-sans antialiased min-h-screen flex flex-col bg-background text-foreground">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
          }}
        />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:start-4 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground focus:shadow-lg"
        >
          {locale === 'ar' ? 'الانتقال إلى المحتوى الرئيسي' : 'Skip to main content'}
        </a>
        <SiteShell
          header={<Header lang={locale} dict={dict} company={company} />}
          footer={<Footer lang={locale} dict={dict} company={company} />}
        >
          {children}
        </SiteShell>
      </body>
    </html>
  );
}
