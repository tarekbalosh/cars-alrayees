'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Car,
  Tags,
  Calendar,
  Users,
  CreditCard,
  Settings,
} from 'lucide-react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n';
import { cn } from '@/lib/utils';

interface AdminSidebarNavProps {
  lang: Locale;
  labels: Dictionary['admin']['nav'];
  onNavigate?: () => void;
}

export function AdminSidebarNav({
  lang,
  labels,
  onNavigate,
}: AdminSidebarNavProps) {
  const pathname = usePathname();

  const navItems = [
    { name: labels.dashboard, href: `/${lang}/admin`, icon: LayoutDashboard },
    { name: labels.cars, href: `/${lang}/admin/cars`, icon: Car },
    { name: labels.categories, href: `/${lang}/admin/categories`, icon: Tags },
    { name: labels.bookings, href: `/${lang}/admin/bookings`, icon: Calendar },
    { name: labels.customers, href: `/${lang}/admin/customers`, icon: Users },
    { name: labels.payments, href: `/${lang}/admin/payments`, icon: CreditCard },
    { name: labels.settings, href: `/${lang}/admin/settings`, icon: Settings },
  ];

  return (
    <nav className="flex-1 p-4 space-y-1.5" aria-label={labels.dashboard}>
      {navItems.map((item) => {
        const isActive =
          item.href === `/${lang}/admin`
            ? pathname === `/${lang}/admin`
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-semibold group',
              isActive
                ? 'bg-primary text-primary-foreground shadow-md shadow-primary/25'
                : 'text-muted-foreground hover:bg-primary/10 hover:text-primary'
            )}
          >
            <item.icon
              className={cn(
                'size-5 shrink-0 transition-transform',
                !isActive && 'group-hover:scale-105'
              )}
              aria-hidden="true"
            />
            <span className="truncate">{item.name}</span>
          </Link>
        );
      })}
    </nav>
  );
}
