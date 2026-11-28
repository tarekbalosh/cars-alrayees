import { requireAdminSession } from '@/lib/auth';
import { getDictionary, type Locale } from '@/i18n';
import {
  getCompanySettingsAuditLogs,
  getLiveCompanySettings,
} from '@/lib/company-settings';
import { getUnresolvedLegalTodos } from '@/config/legal';
import { CompanySettingsClient } from './CompanySettingsClient';

export const dynamic = 'force-dynamic';

export default async function AdminCompanySettingsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale: Locale = lang === 'ar' ? 'ar' : 'en';

  await requireAdminSession();

  const [dict, settings, auditLogs] = await Promise.all([
    getDictionary(locale),
    getLiveCompanySettings(),
    getCompanySettingsAuditLogs(20),
  ]);

  const unresolvedLegalTodos = getUnresolvedLegalTodos(settings);

  return (
    <CompanySettingsClient
      lang={locale}
      copy={dict.admin.settings.company}
      bilingualCopy={dict.admin.bilingual}
      initialSettings={settings}
      initialAuditLogs={auditLogs}
      initialUnresolvedLegalTodos={unresolvedLegalTodos}
    />
  );
}
