'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Globe } from 'lucide-react';
import type { Locale } from '@/i18n/config';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface LanguageSwitcherProps {
  currentLang: Locale;
  className?: string;
}

export function LanguageSwitcher({ currentLang, className }: LanguageSwitcherProps) {
  const pathname = usePathname();
  const targetLang: Locale = currentLang === 'ar' ? 'en' : 'ar';
  const label = currentLang === 'ar' ? 'English' : 'العربية';
  const ariaLabel =
    currentLang === 'ar' ? 'Switch language to English' : 'التبديل إلى اللغة العربية';

  const redirectedPathName = (locale: string) => {
    if (!pathname) return `/${locale}`;
    const segments = pathname.split('/');
    segments[1] = locale;
    return segments.join('/');
  };

  return (
    <Button
      variant="outline"
      size="sm"
      asChild
      className={cn(
        'gap-1.5 rounded-lg border-border/80 bg-background/80 font-semibold text-foreground hover:border-primary/35 hover:bg-muted',
        className
      )}
    >
      <Link href={redirectedPathName(targetLang)} aria-label={ariaLabel} hrefLang={targetLang}>
        <Globe className="size-4 text-primary" aria-hidden="true" />
        <span>{label}</span>
      </Link>
    </Button>
  );
}
