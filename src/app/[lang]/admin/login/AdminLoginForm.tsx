'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import {
  Lock,
  Car,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  Home,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { siteConfig } from '@/config/site';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n';

interface AdminLoginFormProps {
  lang: Locale;
  copy: Dictionary['admin']['login'];
  callbackUrl?: string;
}

export function AdminLoginForm({
  lang,
  copy,
  callbackUrl,
}: AdminLoginFormProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const isRtl = lang === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const resolveErrorMessage = (code: string) => {
    const errors = copy.errors as Record<string, string>;
    return errors[code] ?? copy.errors.DEFAULT;
  };

  const getSafeDestination = () => {
    if (
      callbackUrl &&
      callbackUrl.startsWith(`/${lang}/admin`) &&
      !callbackUrl.startsWith(`/${lang}/admin/login`)
    ) {
      return callbackUrl;
    }
    return `/${lang}/admin`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const res = await signIn('credentials', {
        password,
        redirect: false,
      });

      if (!res || res.error) {
        setError(resolveErrorMessage(res?.error ?? 'DEFAULT'));
        setIsLoading(false);
        return;
      }

      router.replace(getSafeDestination());
      router.refresh();
    } catch {
      setError(copy.errors.DEFAULT);
      setIsLoading(false);
    }
  };

  const { logo } = siteConfig.brand;

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden px-4 py-12">
      {/* Top Bar: Language Switcher & Return to Website */}
      <div className="absolute top-4 inset-x-4 sm:top-6 sm:inset-x-6 z-20 flex items-center justify-between gap-3">
        <Link
          href={`/${lang}`}
          className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20"
        >
          <Home className="size-4 shrink-0" aria-hidden="true" />
          <span>{copy.backToWebsite}</span>
        </Link>

        <LanguageSwitcher
          currentLang={lang}
          className="border-white/25 bg-white/10 text-white backdrop-blur-md hover:border-white/40 hover:bg-white/20 hover:text-white [&_svg]:text-white"
        />
      </div>

      {/* Background Image & Overlay */}
      <div className="absolute inset-0 z-0">
        <Image
          src="/images/seed/car-front.webp"
          alt={logo.alt}
          fill
          className="object-cover"
          preload
        />
        <div className="absolute inset-0 bg-brand-ink/82 backdrop-blur-[2px]" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-ink/96 via-brand-ink/45 to-brand-ink/55" />
      </div>

      {/* Decorative Elements */}
      <div className="absolute inset-0 overflow-hidden z-0 pointer-events-none">
        <div className="absolute top-[-10%] start-[-10%] w-[40%] h-[40%] bg-brand-primary/35 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] end-[-10%] w-[40%] h-[40%] bg-brand-primary-on-dark/15 rounded-full blur-[120px]" />
      </div>

      <div className="relative z-10 w-full max-w-md animate-in fade-in zoom-in duration-500">
        <div className="backdrop-blur-xl bg-white/10 dark:bg-black/25 border border-white/20 shadow-2xl rounded-3xl p-6 sm:p-8 overflow-hidden relative">
          <div className="flex flex-col items-center mb-8">
            <Link
              href={`/${lang}`}
              className="mb-5 inline-flex items-center justify-center focus-visible:rounded-2xl"
            >
              <Image
                src={logo.onDarkSrc}
                alt={logo.alt}
                width={logo.onDarkWidth}
                height={logo.onDarkHeight}
                preload
                className="h-20 sm:h-24 w-auto object-contain transition-opacity duration-200 hover:opacity-95"
              />
            </Link>
            <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2 text-center tracking-tight">
              {copy.title}
            </h1>
            <p className="text-white/70 text-center text-sm">
              {copy.subtitle}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2 relative group">
              <Label htmlFor="password" className="text-white/90 font-medium">
                {copy.passwordLabel}
              </Label>
              <div className="relative">
                <Lock
                  className="absolute start-3.5 top-1/2 -translate-y-1/2 size-5 text-white/45 group-focus-within:text-brand-primary-on-dark transition-colors pointer-events-none"
                  aria-hidden="true"
                />
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={copy.passwordPlaceholder}
                  required
                  disabled={isLoading}
                  className="ps-11 pe-11 bg-black/40 border-white/15 text-white placeholder:text-white/40 focus-visible:ring-brand-primary-on-dark/60 focus-visible:border-brand-primary-on-dark/60 h-12 rounded-xl transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute end-3.5 top-1/2 -translate-y-1/2 text-white/50 hover:text-white transition-colors focus:outline-none"
                  aria-label={showPassword ? copy.hidePassword : copy.showPassword}
                >
                  {showPassword ? (
                    <EyeOff className="size-5" aria-hidden="true" />
                  ) : (
                    <Eye className="size-5" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="text-sm text-red-100 font-medium bg-red-500/25 border border-red-400/50 p-3.5 rounded-xl flex items-center gap-2.5 animate-in slide-in-from-top-2"
              >
                <AlertCircle className="size-4 shrink-0 text-red-300" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <Button
              type="submit"
              className="w-full h-12 rounded-xl bg-brand-primary text-white hover:bg-brand-primary-hover active:scale-[0.99] transition-all duration-200 font-semibold text-base flex items-center justify-center gap-2 border border-white/15 shadow-lg"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <div className="size-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>{copy.authenticating}</span>
                </>
              ) : (
                <>
                  <span>{copy.submit}</span>
                  <ArrowIcon className="size-4 shrink-0" aria-hidden="true" />
                </>
              )}
            </Button>
          </form>

          <div className="mt-8 flex items-center justify-center gap-2 text-white/50 text-xs font-medium tracking-wide">
            <Car className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{copy.footerBadge}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
