'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Car, Tags, Calendar, Users, CreditCard } from 'lucide-react';

interface AdminSidebarNavProps {
  lang: string;
}

export function AdminSidebarNav({ lang }: AdminSidebarNavProps) {
  const pathname = usePathname();

  const navItems = [
    { name: 'Dashboard', href: `/${lang}/admin`, icon: LayoutDashboard },
    { name: 'Cars', href: `/${lang}/admin/cars`, icon: Car },
    { name: 'Categories', href: `/${lang}/admin/categories`, icon: Tags },
    { name: 'Bookings', href: `/${lang}/admin/bookings`, icon: Calendar },
    { name: 'Customers', href: `/${lang}/admin/customers`, icon: Users },
    { name: 'Payments', href: `/${lang}/admin/payments`, icon: CreditCard },
  ];

  return (
    <nav className="flex-1 p-6 space-y-2.5">
      {navItems.map((item) => {
        // Exact match for dashboard, startswith for subpages to keep them active
        const isActive = item.href === `/${lang}/admin` 
          ? pathname === `/${lang}/admin`
          : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center space-x-3 rtl:space-x-reverse px-4 py-3.5 rounded-xl transition-all duration-200 text-sm font-semibold group
              ${isActive 
                ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/30 scale-[1.02]' 
                : 'text-muted-foreground hover:bg-primary/10 hover:text-primary hover:scale-[1.02]'
              }`}
          >
            <item.icon className={`w-5 h-5 transition-transform ${isActive ? '' : 'group-hover:scale-110'}`} />
            <span>{item.name}</span>
          </Link>
        );
      })}
    </nav>
  );
}
