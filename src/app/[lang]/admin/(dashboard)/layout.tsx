import { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth';
import { AdminSidebarNav } from '@/components/layout/AdminSidebarNav';
import { AdminLogoutButton } from '@/components/layout/AdminLogoutButton';
import { AdminTopBar } from '@/components/layout/AdminTopBar';
import { siteConfig } from '@/config/site';
import { getCompanySettings } from '@/lib/company-settings';
import { getDictionary, type Locale } from '@/i18n';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale: Locale = lang === 'ar' ? 'ar' : 'en';
  const session = await getAdminSession();

  // Strict server-side guard (defense in depth alongside proxy.ts)
  if (!session) {
    redirect(`/${locale}/admin/login`);
  }

  const [dict, company] = await Promise.all([
    getDictionary(locale),
    getCompanySettings(),
  ]);
  const logoSrc = company.logoUrl?.trim() || siteConfig.brand.logo.navSrc;
  const brandAlt = siteConfig.brand.logo.alt;

  return (
    <div className="min-h-screen flex bg-surface-subtle dark:bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-72 shrink-0 bg-brand-ink text-white border-e border-white/10 shadow-xs flex-col sticky top-0 h-screen">
        <div className="p-6 border-b border-white/10">
          <Link
            href={`/${locale}/admin`}
            className="inline-flex items-center mb-3.5 rounded-xl bg-white px-3.5 py-2 shadow-xs focus-visible:ring-2 focus-visible:ring-brand-primary-on-dark"
          >
            <Image
              src={logoSrc}
              alt={brandAlt}
              width={siteConfig.brand.logo.navWidth}
              height={siteConfig.brand.logo.navHeight}
              preload
              className="h-9 w-auto object-contain"
            />
          </Link>
          <h2 className="text-lg font-extrabold tracking-tight text-white">
            {dict.admin.panelTitle}
          </h2>
          <p className="text-xs text-white/65 mt-0.5 font-medium">
            {dict.admin.panelSubtitle}
          </p>
        </div>

        <AdminSidebarNav lang={locale} labels={dict.admin.nav} />

        <div className="p-4 border-t border-white/10">
          <AdminLogoutButton
            lang={locale}
            label={dict.admin.logout}
            loadingLabel={dict.admin.loggingOut}
          />
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <AdminTopBar
          lang={locale}
          adminDict={dict.admin}
          logoSrc={logoSrc}
          logoAlt={brandAlt}
        />
        <main className="flex-1 p-4 sm:p-6 md:p-8 lg:p-10 overflow-x-hidden">
          <div className="max-w-6xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
