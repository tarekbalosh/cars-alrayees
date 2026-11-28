'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';

interface SiteShellProps {
  header: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}

const ADMIN_ROUTE_PATTERN = /^\/(ar|en)\/admin(\/|$)/;

export function SiteShell({ header, footer, children }: SiteShellProps) {
  const pathname = usePathname();
  const isAdminRoute = ADMIN_ROUTE_PATTERN.test(pathname ?? '');

  if (isAdminRoute) {
    return (
      <div id="main-content" className="flex-1 flex flex-col">
        {children}
      </div>
    );
  }

  return (
    <>
      {header}
      <main id="main-content" className="flex-1 flex flex-col">
        {children}
      </main>
      {footer}
    </>
  );
}
