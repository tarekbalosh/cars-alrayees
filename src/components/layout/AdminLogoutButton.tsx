'use client';

import { useState } from 'react';
import { signOut } from 'next-auth/react';
import { LogOut, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Locale } from '@/i18n/config';

interface AdminLogoutButtonProps {
  lang: Locale;
  label: string;
  loadingLabel: string;
}

export function AdminLogoutButton({
  lang,
  label,
  loadingLabel,
}: AdminLogoutButtonProps) {
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleLogout = async () => {
    setIsSigningOut(true);
    await signOut({ callbackUrl: `/${lang}/admin/login` });
  };

  return (
    <Button
      type="button"
      variant="ghost"
      onClick={handleLogout}
      disabled={isSigningOut}
      className="w-full justify-start gap-3 text-destructive hover:text-destructive hover:bg-destructive/10 rounded-xl font-semibold h-11 px-4"
    >
      {isSigningOut ? (
        <Loader2 className="size-5 shrink-0 animate-spin" aria-hidden="true" />
      ) : (
        <LogOut className="size-5 shrink-0 rtl:rotate-180" aria-hidden="true" />
      )}
      <span>{isSigningOut ? loadingLabel : label}</span>
    </Button>
  );
}
