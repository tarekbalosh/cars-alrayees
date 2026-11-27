import type { Metadata } from 'next';
import {
  Outfit,
  Plus_Jakarta_Sans,
  Cairo,
  IBM_Plex_Sans_Arabic,
  Geist_Mono,
} from 'next/font/google';
import '../globals.css';
import { isValidLocale, type Locale } from '@/i18n/config';
import { notFound } from 'next/navigation';
import { SITE_NAME, SITE_NAME_AR, SITE_URL } from '@/lib/constants';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { getDictionary } from '@/i18n';

const enHeading = Outfit({
  variable: '--font-en-heading',
  subsets: ['latin'],
  display: 'swap',
});

const enSans = Plus_Jakarta_Sans({
  variable: '--font-en-sans',
  subsets: ['latin'],
  display: 'swap',
});

const arHeading = Cairo({
  variable: '--font-ar-heading',
  subsets: ['arabic', 'latin'],
  display: 'swap',
});

const arSans = IBM_Plex_Sans_Arabic({
  variable: '--font-ar-sans',
  subsets: ['arabic', 'latin'],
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
  const siteName = lang === 'ar' ? SITE_NAME_AR : SITE_NAME;

  return {
    title: {
      template: `%s | ${siteName}`,
      default: siteName,
    },
    description:
      lang === 'ar'
        ? 'خدمات تأجير السيارات الرائدة في ماليزيا. استأجر سيارات فخمة، اقتصادية، وعائلية بأفضل الأسعار.'
        : 'Premium car rental services in Malaysia. Rent luxury, economy, SUV and sports cars at competitive prices.',
    metadataBase: new URL(SITE_URL),
    alternates: {
      languages: {
        'en-US': '/en',
        'ar-SA': '/ar',
      },
    },
    openGraph: {
      title: siteName,
      description:
        lang === 'ar'
          ? 'خدمات تأجير السيارات الرائدة في ماليزيا'
          : 'Premium car rental services in Malaysia',
      url: SITE_URL,
      siteName,
      locale: lang === 'ar' ? 'ar_SA' : 'en_US',
      type: 'website',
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
  const dict = await getDictionary(locale);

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
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:start-4 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground focus:shadow-lg"
        >
          {locale === 'ar' ? 'الانتقال إلى المحتوى الرئيسي' : 'Skip to main content'}
        </a>
        <Header lang={locale} dict={dict} />
        <main id="main-content" className="flex-1 flex flex-col">
          {children}
        </main>
        <Footer lang={locale} dict={dict} />
      </body>
    </html>
  );
}
