import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Container } from './Container';
import type { Locale } from '@/i18n';

interface PageHeroProps {
  title: string;
  description?: string;
  eyebrow?: string;
  imageSrc?: string;
  imageAlt?: string;
  actions?: React.ReactNode;
  backLink?: {
    href: string;
    label: string;
    lang: Locale;
  };
  align?: 'start' | 'center';
  compact?: boolean;
  className?: string;
}

export function PageHero({
  title,
  description,
  eyebrow,
  imageSrc,
  imageAlt = '',
  actions,
  backLink,
  align = 'start',
  compact = false,
  className,
}: PageHeroProps) {
  const isCentered = align === 'center';
  const BackIcon = backLink?.lang === 'ar' ? ArrowRight : ArrowLeft;

  return (
    <section
      className={cn(
        'relative isolate overflow-hidden bg-brand-ink text-white',
        compact ? 'py-10 md:py-14' : 'py-14 md:py-20',
        className
      )}
    >
      {/* Optional Background Image */}
      {imageSrc && (
        <div className="absolute inset-0 -z-20">
          <Image
            src={imageSrc}
            alt={imageAlt}
            fill
            sizes="100vw"
            className="object-cover object-center opacity-25"
            preload
          />
        </div>
      )}

      {/* Brand Charcoal & Burgundy Gradient Scrim */}
      <div
        className="absolute inset-0 -z-10 bg-gradient-to-br from-brand-ink/96 via-brand-ink/90 to-brand-primary/75"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -top-24 -end-24 -z-10 h-72 w-72 rounded-full bg-brand-primary/25 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="brand-silver-divider pointer-events-none absolute inset-x-0 bottom-0"
        aria-hidden="true"
      />

      <Container>
        <div
          className={cn(
            'flex flex-col gap-4',
            isCentered
              ? 'items-center text-center max-w-3xl mx-auto'
              : 'items-start text-start max-w-3xl'
          )}
        >
          {backLink && (
            <Link
              href={backLink.href}
              className="inline-flex items-center gap-2 text-sm font-medium text-white/80 hover:text-white transition-colors mb-1"
            >
              <BackIcon className="size-4" aria-hidden="true" />
              <span>{backLink.label}</span>
            </Link>
          )}

          {eyebrow && (
            <Badge variant="dark" className="px-3.5 py-1 text-xs uppercase tracking-wider">
              {eyebrow}
            </Badge>
          )}

          <h1
            className={cn(
              'font-heading font-extrabold tracking-tight text-white leading-tight',
              compact
                ? 'text-3xl sm:text-4xl'
                : 'text-3xl sm:text-4xl md:text-5xl'
            )}
          >
            {title}
          </h1>

          {description && (
            <p className="text-base sm:text-lg text-white/85 leading-relaxed max-w-2xl">
              {description}
            </p>
          )}

          {actions && (
            <div className="mt-2 flex flex-wrap items-center gap-3">
              {actions}
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}
