import Link from 'next/link';
import { CarFront, Phone, Mail, MapPin } from 'lucide-react';
import type { Locale, Dictionary } from '@/i18n';
import { getBrandName, siteConfig } from '@/config/site';
import { Container } from '@/components/design-system';

interface FooterProps {
  lang: Locale;
  dict: Dictionary;
}

export function Footer({ lang, dict }: FooterProps) {
  const siteName = getBrandName(lang);
  const year = new Date().getFullYear();
  const shortAddress =
    lang === 'ar'
      ? siteConfig.contact.address.shortAr
      : siteConfig.contact.address.shortEn;

  const quickLinks = [
    { href: `/${lang}`, label: dict.nav.home },
    { href: `/${lang}/cars`, label: dict.nav.cars },
    { href: `/${lang}/services`, label: dict.nav.services },
    { href: `/${lang}/about`, label: dict.nav.about },
    { href: `/${lang}/contact`, label: dict.nav.contact },
  ];

  return (
    <footer className="mt-auto border-t border-white/10 bg-[#0b1f33] text-white">
      <Container className="py-14 md:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand & Social */}
          <div className="md:col-span-5 space-y-5">
            <Link href={`/${lang}`} className="inline-flex items-center gap-2.5 group">
              <span className="flex size-10 items-center justify-center rounded-xl bg-white/10 text-brand-accent-on-dark border border-white/15">
                <CarFront className="size-5" aria-hidden="true" />
              </span>
              <span className="font-heading text-2xl font-extrabold tracking-tight text-white">
                {siteName}
              </span>
            </Link>

            <p className="max-w-sm text-sm sm:text-base leading-relaxed text-white/75">
              {dict.footer.description}
            </p>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-white/60 mb-3">
                {dict.footer.followUs}
              </p>
              <div className="flex items-center gap-3">
                <a
                  href={siteConfig.social.facebook}
                  aria-label="Facebook"
                  className="flex size-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/80 transition-colors hover:border-brand-accent-on-dark/50 hover:bg-brand-accent hover:text-white"
                >
                  <svg className="size-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fillRule="evenodd"
                      d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z"
                      clipRule="evenodd"
                    />
                  </svg>
                </a>
                <a
                  href={siteConfig.social.instagram}
                  aria-label="Instagram"
                  className="flex size-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/80 transition-colors hover:border-brand-accent-on-dark/50 hover:bg-brand-accent hover:text-white"
                >
                  <svg className="size-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fillRule="evenodd"
                      d="M12.315 2c2.43 0 2.784.013 3.808.06 1.064.049 1.791.218 2.427.465a4.902 4.902 0 011.772 1.153 4.902 4.902 0 011.153 1.772c.247.636.416 1.363.465 2.427.048 1.067.06 1.407.06 4.123v.08c0 2.643-.012 2.987-.06 4.043-.049 1.064-.218 1.791-.465 2.427a4.902 4.902 0 01-1.153 1.772 4.902 4.902 0 01-1.772 1.153c-.636.247-1.363.416-2.427.465-1.067.048-1.407.06-4.123.06h-.08c-2.643 0-2.987-.012-4.043-.06-1.064-.049-1.791-.218-2.427-.465a4.902 4.902 0 01-1.772-1.153 4.902 4.902 0 01-1.153-1.772c-.247-.636-.416-1.363-.465-2.427-.047-1.024-.06-1.379-.06-3.808v-.63c0-2.43.013-2.784.06-3.808.049-1.064.218-1.791.465-2.427a4.902 4.902 0 011.153-1.772A4.902 4.902 0 015.45 2.525c.636-.247 1.363-.416 2.427-.465C8.901 2.013 9.256 2 11.685 2h.63zm-.081 1.802h-.468c-2.456 0-2.784.011-3.807.058-.975.045-1.504.207-1.857.344-.467.182-.8.398-1.15.748-.35.35-.566.683-.748 1.15-.137.353-.3.882-.344 1.857-.047 1.023-.058 1.351-.058 3.807v.468c0 2.456.011 2.784.058 3.807.045.975.207 1.504.344 1.857.182.466.399.8.748 1.15.35.35.683.566 1.15.748.353.137.882.3 1.857.344 1.054.048 1.37.058 4.041.058h.08c2.597 0 2.917-.01 3.96-.058.976-.045 1.505-.207 1.858-.344.466-.182.8-.398 1.15-.748.35-.35.566-.683.748-1.15.137-.353.3-.882.344-1.857.048-1.055.058-1.37.058-4.041v-.08c0-2.597-.01-2.917-.058-3.96-.045-.976-.207-1.505-.344-1.858a3.097 3.097 0 00-.748-1.15 3.098 3.098 0 00-1.15-.748c-.353-.137-.882-.3-1.857-.344-1.023-.047-1.351-.058-3.807-.058zM12 6.865a5.135 5.135 0 110 10.27 5.135 5.135 0 010-10.27zm0 1.802a3.333 3.333 0 100 6.666 3.333 3.333 0 000-6.666zm5.338-3.205a1.2 1.2 0 110 2.4 1.2 1.2 0 010-2.4z"
                      clipRule="evenodd"
                    />
                  </svg>
                </a>
                <a
                  href={siteConfig.social.twitter}
                  aria-label="X"
                  className="flex size-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/80 transition-colors hover:border-brand-accent-on-dark/50 hover:bg-brand-accent hover:text-white"
                >
                  <svg className="size-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M8.29 20.251c7.547 0 11.675-6.253 11.675-11.675 0-.178 0-.355-.012-.53A8.348 8.348 0 0022 5.92a8.19 8.19 0 01-2.357.646 4.118 4.118 0 001.804-2.27 8.224 8.224 0 01-2.605.996 4.107 4.107 0 00-6.993 3.743 11.65 11.65 0 01-8.457-4.287 4.106 4.106 0 001.27 5.477A4.072 4.072 0 012.8 9.713v.052a4.105 4.105 0 003.292 4.022 4.095 4.095 0 01-1.853.07 4.108 4.108 0 003.834 2.85A8.233 8.233 0 012 18.407a11.616 11.616 0 006.29 1.84" />
                  </svg>
                </a>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-3">
            <h2 className="font-heading text-base font-bold text-white mb-5">
              {dict.footer.quickLinks}
            </h2>
            <ul className="space-y-3 text-sm sm:text-base text-white/75">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-block transition-colors hover:text-brand-accent-on-dark"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Info */}
          <div className="md:col-span-4">
            <h2 className="font-heading text-base font-bold text-white mb-5">
              {dict.footer.contactInfo}
            </h2>
            <ul className="space-y-4 text-sm sm:text-base text-white/75">
              <li className="flex items-start gap-3">
                <Phone className="size-5 text-brand-accent-on-dark shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wider text-white/60 mb-0.5">
                    {dict.contact.phone}
                  </span>
                  <a
                    href={siteConfig.contact.phoneHref}
                    dir="ltr"
                    className="inline-block text-white/90 hover:text-brand-accent-on-dark transition-colors"
                  >
                    {siteConfig.contact.phoneDisplay}
                  </a>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Mail className="size-5 text-brand-accent-on-dark shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wider text-white/60 mb-0.5">
                    {dict.contact.email}
                  </span>
                  <a
                    href={siteConfig.contact.emailHref}
                    dir="ltr"
                    className="inline-block text-white/90 hover:text-brand-accent-on-dark transition-colors"
                  >
                    {siteConfig.contact.email}
                  </a>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="size-5 text-brand-accent-on-dark shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wider text-white/60 mb-0.5">
                    {dict.footer.address}
                  </span>
                  <span className="text-white/90">{shortAddress}</span>
                </div>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-12 pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-white/65">
          <p>
            © {year} {siteName}. {dict.footer.rights}.
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <Link
              href={siteConfig.legal.privacyHref}
              className="hover:text-white transition-colors"
            >
              {dict.footer.privacyPolicy}
            </Link>
            <Link
              href={siteConfig.legal.termsHref}
              className="hover:text-white transition-colors"
            >
              {dict.footer.termsOfService}
            </Link>
          </div>
        </div>
      </Container>
    </footer>
  );
}
