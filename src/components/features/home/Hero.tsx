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
          className="object-cover object-[center_62%] opacity-90"
          priority
        />
      </div>

      {/* Directional Brand Navy Scrim (darker behind text for WCAG AA, clearer on vehicle side) */}
      <div
        className={`absolute inset-0 -z-10 ${
          isRtl
            ? 'bg-gradient-to-l from-primary-deep/92 via-primary-deep/78 to-primary-deep/62 lg:from-primary-deep/94 lg:via-primary-deep/75 lg:via-52% lg:to-primary-deep/15'
            : 'bg-gradient-to-r from-primary-deep/92 via-primary-deep/78 to-primary-deep/62 lg:from-primary-deep/94 lg:via-primary-deep/75 lg:via-52% lg:to-primary-deep/15'
        }`}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-primary-deep/55 via-transparent to-primary-deep/25"
        aria-hidden="true"
      />

      <Container>
        <div className="flex flex-col items-start text-start max-w-2xl lg:max-w-3xl gap-5 sm:gap-6">
          <Badge
            variant="dark"
            className={`px-3.5 py-1 text-xs border-white/20 bg-primary-deep/55 ${
              isRtl ? 'tracking-normal' : 'uppercase tracking-wider'
            }`}
          >
            {dict.hero.eyebrow}
          </Badge>

          <h1
            className={`font-heading text-3xl sm:text-5xl lg:text-6xl font-extrabold text-white text-balance ${
              isRtl
                ? 'leading-[1.24] tracking-normal'
                : 'leading-[1.12] tracking-tight'
            }`}
          >
            {dict.hero.title}
          </h1>

          <p className="text-base sm:text-xl text-white/90 max-w-xl leading-relaxed text-pretty">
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
              className="border-white/30 bg-primary-deep/45 backdrop-blur-xs text-white hover:bg-white/20 hover:border-white/45 hover:text-white"
            >
              <Link href={`/${lang}/services`}>{dict.hero.ctaSecondary}</Link>
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
