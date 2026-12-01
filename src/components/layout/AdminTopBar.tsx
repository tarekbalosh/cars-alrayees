'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Menu, ExternalLink } from 'lucide-react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n';
import { siteConfig } from '@/config/site';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { LanguageSwitcher } from './LanguageSwitcher';
import { AdminSidebarNav } from './AdminSidebarNav';
import { AdminLogoutButton } from './AdminLogoutButton';

interface AdminTopBarProps {
  lang: Locale;
  adminDict: Dictionary['admin'];
  logoSrc?: string;
  logoAlt?: string;
}

export function AdminTopBar({
  lang,
  adminDict,
  logoSrc,
  logoAlt,
}: AdminTopBarProps) {
  const [open, setOpen] = useState(false);
  const isRtl = lang === 'ar';
  const resolvedLogoSrc = logoSrc?.trim() || siteConfig.brand.logo.navSrc;
  const resolvedLogoAlt = logoAlt?.trim() || siteConfig.brand.logo.alt;

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-card/95 px-4 md:px-8 backdrop-blur-md">
      <div className="flex items-center gap-3">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              className="md:hidden"
              aria-label={adminDict.openMenu}
            >
              <Menu className="size-5" aria-hidden="true" />
            </Button>
          </SheetTrigger>
          <SheetContent
            side={isRtl ? 'right' : 'left'}
            className="w-[82vw] max-w-xs p-0 flex flex-col bg-brand-ink text-white border-white/10"
          >
            <SheetHeader className="border-b border-white/10 px-5 py-4 text-start">
              <SheetTitle className="flex flex-col items-start gap-2.5">
                <span className="inline-flex items-center rounded-xl bg-white px-3 py-1.5 shadow-xs">
                  <Image
                    src={resolvedLogoSrc}
                    alt={resolvedLogoAlt}
                    width={siteConfig.brand.logo.navWidth}
                    height={siteConfig.brand.logo.navHeight}
                    className="h-8 w-auto object-contain"
                  />
                </span>
                <div className="min-w-0">
                  <div className="text-base font-extrabold text-white leading-tight">
                    {adminDict.panelTitle}
                  </div>
                  <div className="text-xs font-medium text-white/65 truncate">
                    {adminDict.panelSubtitle}
                  </div>
                </div>
              </SheetTitle>
            </SheetHeader>

            <AdminSidebarNav
              lang={lang}
              labels={adminDict.nav}
              onNavigate={() => setOpen(false)}
            />

            <div className="border-t border-white/10 p-4 space-y-2">
              <AdminLogoutButton
                lang={lang}
                label={adminDict.logout}
                loadingLabel={adminDict.loggingOut}
              />
            </div>
          </SheetContent>
        </Sheet>

        <div className="flex items-center gap-2.5 md:hidden">
          <Image
            src={resolvedLogoSrc}
            alt={resolvedLogoAlt}
            width={siteConfig.brand.logo.navWidth}
            height={siteConfig.brand.logo.navHeight}
            className="h-8 w-auto object-contain"
          />
          <span className="text-sm font-bold text-primary">
            {adminDict.panelTitle}
          </span>
        </div>

        <span className="hidden md:inline-block text-sm font-semibold text-muted-foreground">
          {adminDict.panelTitle} — {adminDict.panelSubtitle}
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        <Button
          variant="ghost"
          size="sm"
          asChild
          className="gap-1.5 text-muted-foreground hover:text-foreground"
        >
          <Link href={`/${lang}`}>
            <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{adminDict.backToSite}</span>
          </Link>
        </Button>

        <LanguageSwitcher currentLang={lang} />
      </div>
    </header>
  );
}
