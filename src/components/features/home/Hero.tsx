import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { Dictionary, Locale } from '@/i18n';
import { siteConfig } from '@/config/site';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Container } from '@/components/design-system';

interface HeroProps {
  dict: Dictionary;
  lang: Locale;
}

export function Hero({ dict, lang }: HeroProps) {
  const isRtl = lang === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <section className="relative isolate w-full overflow-hidden bg-primary text-primary-foreground py-20 sm:py-28 lg:py-32">
      {/* Background Image */}
      <div className="absolute inset-0 -z-20">
        <Image
          src={siteConfig.images.hero}
          alt={dict.hero.title}
          fill
          sizes="100vw"
          className="object-cover object-center opacity-35"
          priority
        />
      </div>

      {/* High-contrast Midnight Navy Scrim */}
      <div
        className="absolute inset-0 -z-10 bg-gradient-to-br from-[#081829]/95 via-primary/85 to-[#0f2942]/70"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -top-28 -end-24 -z-10 h-96 w-96 rounded-full bg-brand-accent-on-dark/15 blur-3xl"
        aria-hidden="true"
      />

      <Container>
        <div className="flex flex-col items-start text-start max-w-3xl gap-6">
          <Badge variant="dark" className="px-3.5 py-1 text-xs uppercase tracking-wider">
            {dict.hero.eyebrow}
          </Badge>

          <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.12]">
            {dict.hero.title}
          </h1>

          <p className="text-lg sm:text-xl text-white/85 max-w-2xl leading-relaxed">
            {dict.hero.subtitle}
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2 w-full sm:w-auto">
            <Button variant="accent" size="lg" asChild>
              <Link href={`/${lang}/cars`}>
                <span>{dict.hero.cta}</span>
                <ArrowIcon className="size-4" aria-hidden="true" />
              </Link>
            </Button>

            <Button
              variant="outline"
              size="lg"
              asChild
              className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:border-white/40 hover:text-white"
            >
              <Link href={`/${lang}/contact`}>{dict.hero.ctaSecondary}</Link>
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
