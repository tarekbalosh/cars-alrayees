'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, ArrowLeft, ArrowRight } from 'lucide-react';
import type { Locale, Dictionary } from '@/i18n';
import { siteConfig } from '@/config/site';
import {
  getLocalizedBrandName,
  type CompanySettingsData,
} from '@/lib/company-settings-validation';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from '@/components/ui/sheet';
import { Container } from '@/components/design-system';
import { LanguageSwitcher } from './LanguageSwitcher';

interface HeaderProps {
  lang: Locale;
  dict: Dictionary;
  company?: Pick<CompanySettingsData, 'brandNameEn' | 'brandNameAr' | 'logoUrl'>;
}

export function Header({ lang, dict, company }: HeaderProps) {
  const { logo } = siteConfig.brand;
  const logoSrc = company?.logoUrl?.trim() || logo.navSrc;
  const logoAlt = company ? getLocalizedBrandName(company, lang) : logo.alt;
  const pathname = usePathname();
  const isRtl = lang === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const [scrolled, setScrolled] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = [
    { href: `/${lang}`, label: dict.nav.home, exact: true },
    { href: `/${lang}/cars`, label: dict.nav.cars, exact: false },
    { href: `/${lang}/services`, label: dict.nav.services, exact: false },
    { href: `/${lang}/about`, label: dict.nav.about, exact: false },
    { href: `/${lang}/contact`, label: dict.nav.contact, exact: false },
  ];

  const isActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header
      className={cn(
        'sticky top-0 z-50 w-full border-b transition-all duration-200',
        scrolled
          ? 'border-border bg-background/95 shadow-sm backdrop-blur-md'
          : 'border-border/60 bg-background/90 backdrop-blur-xs'
      )}
    >
      <Container>
        <div className="flex h-16 md:h-18 items-center justify-between gap-4">
          {/* Brand Logo */}
          <Link
            href={`/${lang}`}
            className="inline-flex items-center shrink-0 group focus-visible:rounded-lg py-1"
          >
            <Image
              src={logoSrc}
              alt={logoAlt}
              width={logo.navWidth}
              height={logo.navHeight}
              preload
              className="h-12 md:h-14 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.02]"
            />
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label={dict.nav.menuTitle}
            className="hidden lg:flex items-center gap-1"
          >
            {navItems.map((item) => {
              const active = isActive(item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'rounded-lg px-3.5 py-2 text-sm font-medium transition-colors',
                    active
                      ? 'bg-primary/10 text-primary font-semibold'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right / End Actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <LanguageSwitcher currentLang={lang} className="hidden sm:inline-flex" />

            <Button variant="accent" size="sm" asChild className="hidden sm:inline-flex">
              <Link href={`/${lang}/cars`}>
                <span>{dict.nav.bookNow}</span>
                <ArrowIcon className="size-4" aria-hidden="true" />
              </Link>
            </Button>

            {/* Mobile Drawer Trigger */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon-sm"
                  className="lg:hidden"
                  aria-label={dict.nav.openMenu}
                >
                  <Menu className="size-5" aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side={isRtl ? 'left' : 'right'}
                className="w-[85vw] max-w-xs p-0 flex flex-col"
              >
                <SheetHeader className="border-b border-border px-5 py-4 text-start">
                  <SheetTitle className="flex items-center">
                    <Image
                      src={logoSrc}
                      alt={logoAlt}
                      width={logo.navWidth}
                      height={logo.navHeight}
                      className="h-11 w-auto object-contain"
                    />
                  </SheetTitle>
                </SheetHeader>

                <nav
                  aria-label={dict.nav.menuTitle}
                  className="flex flex-col gap-1 p-4 flex-1"
                >
                  {navItems.map((item) => {
                    const active = isActive(item.href, item.exact);
                    return (
                      <SheetClose asChild key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={active ? 'page' : undefined}
                          className={cn(
                            'flex items-center rounded-xl px-4 py-3 text-base font-medium transition-colors',
                            active
                              ? 'bg-primary/10 text-primary font-semibold'
                              : 'text-foreground/80 hover:bg-muted hover:text-foreground'
                          )}
                        >
                          {item.label}
                        </Link>
                      </SheetClose>
                    );
                  })}
                </nav>

                <div className="border-t border-border p-4 space-y-3 bg-surface-subtle/60">
                  <LanguageSwitcher currentLang={lang} className="w-full justify-center" />
                  <SheetClose asChild>
                    <Button variant="accent" size="default" asChild className="w-full">
                      <Link href={`/${lang}/cars`}>
                        <span>{dict.nav.bookNow}</span>
                        <ArrowIcon className="size-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  </SheetClose>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </Container>
    </header>
  );
}
