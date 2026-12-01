import Link from 'next/link';
import { ArrowLeft, ArrowRight, MessageCircle } from 'lucide-react';
import type { Dictionary, Locale } from '@/i18n';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Container } from './Container';
import { Section } from './Section';
import { buildWhatsAppUrl } from '@/lib/company-settings-validation';

interface CTASectionProps {
  lang: Locale;
  dict: Dictionary;
  eyebrow?: string;
  title?: string;
  description?: string;
  showWhatsApp?: boolean;
  whatsappNumber?: string | null;
}

export function CTASection({
  lang,
  dict,
  eyebrow,
  title,
  description,
  showWhatsApp = false,
  whatsappNumber,
}: CTASectionProps) {
  const isRtl = lang === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const whatsappHref = showWhatsApp ? buildWhatsAppUrl(whatsappNumber) : null;

  return (
    <Section spacing="md" tone="default">
      <Container>
        <div className="relative isolate overflow-hidden rounded-3xl bg-brand-ink px-6 py-12 sm:px-10 md:px-14 md:py-16 text-white shadow-[var(--ds-shadow-elevated)] border border-white/10">
          {/* Decorative glow */}
          <div
            className="pointer-events-none absolute -top-20 -end-20 -z-10 h-64 w-64 rounded-full bg-brand-primary/35 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 -start-24 -z-10 h-64 w-64 rounded-full bg-white/10 blur-3xl"
            aria-hidden="true"
          />

          <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <Badge variant="dark" className="px-3.5 py-1">
                {eyebrow ?? dict.cta.eyebrow}
              </Badge>
              <h2 className="font-heading text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-white leading-tight">
                {title ?? dict.cta.title}
              </h2>
              <p className="text-base sm:text-lg text-white/80 leading-relaxed">
                {description ?? dict.cta.description}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 shrink-0">
              <Button variant="accent" size="lg" asChild>
                <Link href={`/${lang}/cars`}>
                  <span>{dict.cta.browseVehicles}</span>
                  <ArrowIcon className="size-4" aria-hidden="true" />
                </Link>
              </Button>

              <Button
                variant="outline"
                size="lg"
                asChild
                className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:border-white/40 hover:text-white"
              >
                <Link href={`/${lang}/contact`}>{dict.cta.contactUs}</Link>
              </Button>

              {whatsappHref && (
                <Button
                  variant="ghost"
                  size="lg"
                  asChild
                  className="text-white hover:bg-white/15 hover:text-white"
                >
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle className="size-4" aria-hidden="true" />
                    <span>{dict.cta.whatsapp}</span>
                  </a>
                </Button>
              )}
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}
