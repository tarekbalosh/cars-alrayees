import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth';
import { getDictionary, type Locale } from '@/i18n';
import { AdminLoginForm } from './AdminLoginForm';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const { lang } = await params;
  const { callbackUrl } = await searchParams;
  const locale: Locale = lang === 'ar' ? 'ar' : 'en';

  const session = await getAdminSession();
  if (session) {
    redirect(`/${locale}/admin`);
  }

  const dict = await getDictionary(locale);

  return (
    <AdminLoginForm
      lang={locale}
      copy={dict.admin.login}
      callbackUrl={callbackUrl}
    />
  );
}
