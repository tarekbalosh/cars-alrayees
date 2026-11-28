import { requireAdminSession } from '@/lib/auth';
import { getAdminCredentialSummary } from '@/lib/admin-credentials';
import { getDictionary, type Locale } from '@/i18n';
import { SettingsClient } from './SettingsClient';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale: Locale = lang === 'ar' ? 'ar' : 'en';

  await requireAdminSession();

  const [dict, summary] = await Promise.all([
    getDictionary(locale),
    getAdminCredentialSummary(),
  ]);

  return (
    <SettingsClient
      lang={locale}
      copy={dict.admin.settings}
      passwordChangedAtIso={
        summary.passwordChangedAt
          ? summary.passwordChangedAt.toISOString()
          : null
      }
      sessionVersion={summary.sessionVersion}
    />
  );
}
