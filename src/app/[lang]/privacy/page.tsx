import type { Metadata } from 'next';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n';
import {
  getCompanySettings,
  resolveLegalCompanyFromSettings,
} from '@/lib/company-settings';
import { getPrivacySections } from '@/lib/privacy-policy';
import { LegalDocumentLayout } from '@/components/features/legal/LegalDocumentLayout';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale = lang as Locale;
  const dict = await getDictionary(locale);

  return {
    title: dict.legal.privacyTitle,
    description: dict.legal.privacySubtitle,
    alternates: {
      languages: {
        'en-US': '/en/privacy',
        'ar-SA': '/ar/privacy',
      },
    },
  };
}

export default async function PrivacyPolicyPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale = lang as Locale;
  const [dict, rawSettings] = await Promise.all([
    getDictionary(locale),
    getCompanySettings(),
  ]);
  const company = resolveLegalCompanyFromSettings(rawSettings);

  return (
    <LegalDocumentLayout
      lang={locale}
      dict={dict}
      company={company}
      activePage="privacy"
      title={dict.legal.privacyTitle}
      subtitle={dict.legal.privacySubtitle}
      sections={getPrivacySections(locale, company)}
    />
  );
}
