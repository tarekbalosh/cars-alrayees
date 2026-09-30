import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { Dictionary, Locale } from '@/i18n';

interface HeroProps {
  dict: Dictionary;
  lang: Locale;
}

import Image from 'next/image';

export function Hero({ dict, lang }: HeroProps) {
  const isRtl = lang === 'ar';
  const Icon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <section className="relative w-full overflow-hidden pt-32 pb-40 min-h-[80vh] flex items-center">
      {/* Background Image */}
      <div className="absolute inset-0 -z-20">
        <Image 
          src="https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&q=80"
          alt="Luxury car on a beautiful road"
          fill
          className="object-cover object-center"
          priority
        />
      </div>
      
      {/* Gradient Overlay for text readability */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/60 to-black/30 -z-10" />
      <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent -z-10" />
      
      <div className="container mx-auto px-4 flex flex-col items-start text-start relative z-10">
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-6 max-w-4xl text-white drop-shadow-md leading-tight">
          {dict.hero.title}
        </h1>
        <p className="text-xl md:text-2xl text-white/90 mb-10 max-w-2xl leading-relaxed drop-shadow">
          {dict.hero.subtitle}
        </p>
        <div className="flex flex-col sm:flex-row gap-4">
          <Button size="lg" asChild className="font-semibold text-lg px-8 h-14 rounded-full shadow-lg hover:shadow-primary/50 transition-all duration-300 hover:-translate-y-1 bg-primary text-primary-foreground border-0">
            <Link href={`/${lang}/cars`}>
              {dict.hero.cta}
              <Icon className="ml-2 h-5 w-5 rtl:mr-2 rtl:ml-0" />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild className="font-semibold text-lg px-8 h-14 rounded-full backdrop-blur-md bg-white/10 border-white/30 text-white hover:bg-white/20 hover:text-white transition-all duration-300 hover:-translate-y-1">
            <Link href={`/${lang}/contact`}>
              {dict.hero.ctaSecondary}
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
