import { ReactNode } from 'react';
import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AdminSidebarNav } from '@/components/layout/AdminSidebarNav';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const session = await getServerSession(authOptions);

  // Fallback protection if middleware misses it
  if (!session) {
    redirect(`/${lang}/admin/login`);
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 dark:bg-background">
      {/* Sidebar */}
      <aside className="w-full md:w-72 bg-card border-r shadow-[2px_0_8px_-3px_rgba(0,0,0,0.05)] flex flex-col z-10">
        <div className="p-8 border-b border-border/50">
          <h2 className="text-2xl font-black bg-gradient-to-br from-primary to-blue-600 bg-clip-text text-transparent">
            Admin Panel
          </h2>
          <p className="text-sm text-muted-foreground mt-1 font-medium">Manage your platform</p>
        </div>
        
        <AdminSidebarNav lang={lang} />
        <div className="p-6 border-t border-border/50">
          <form action="/api/auth/signout" method="POST">
            <input type="hidden" name="csrfToken" value="" />
            <Button type="submit" variant="ghost" className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10 rounded-xl font-semibold h-12">
              <LogOut className="w-5 h-5 mr-3 rtl:ml-3 rtl:mr-0" />
              Logout
            </Button>
          </form>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-10 overflow-auto">
        <div className="max-w-6xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
