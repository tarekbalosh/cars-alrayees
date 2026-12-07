import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowUpRight,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Wrench,
} from 'lucide-react';
import type { Locale, Dictionary } from '@/i18n';
import { siteConfig } from '@/config/site';
import {
  buildGoogleMapsHref,
  buildMailtoHref,
  buildTelHref,
  buildWhatsAppUrl,
  getActiveSocialLinks,
  getLocalizedAddress,
  getLocalizedShortDescription,
  type ActiveSocialLink,
  type CompanySettingsData,
} from '@/lib/company-settings-validation';
import { Container } from '@/components/design-system';

interface FooterProps {
  lang: Locale;
  dict: Dictionary;
  company: CompanySettingsData;
}

function SocialIcon({ platform }: { platform: ActiveSocialLink['platform'] }) {
  switch (platform) {
    case 'facebook':
      return (
        <svg className="size-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fillRule="evenodd"
            d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z"
            clipRule="evenodd"
          />
        </svg>
      );
    case 'instagram':
      return (
        <svg className="size-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fillRule="evenodd"
            d="M12.315 2c2.43 0 2.784.013 3.808.06 1.064.049 1.791.218 2.427.465a4.902 4.902 0 011.772 1.153 4.902 4.902 0 011.153 1.772c.247.636.416 1.363.465 2.427.048 1.067.06 1.407.06 4.123v.08c0 2.643-.012 2.987-.06 4.043-.049 1.064-.218 1.791-.465 2.427a4.902 4.902 0 01-1.153 1.772 4.902 4.902 0 01-1.772 1.153c-.636.247-1.363.416-2.427.465-1.067.048-1.407.06-4.123.06h-.08c-2.643 0-2.987-.012-4.043-.06-1.064-.049-1.791-.218-2.427-.465a4.902 4.902 0 01-1.772-1.153 4.902 4.902 0 01-1.153-1.772c-.247-.636-.416-1.363-.465-2.427-.047-1.024-.06-1.379-.06-3.808v-.63c0-2.43.013-2.784.06-3.808.049-1.064.218-1.791.465-2.427a4.902 4.902 0 011.153-1.772A4.902 4.902 0 015.45 2.525c.636-.247 1.363-.416 2.427-.465C8.901 2.013 9.256 2 11.685 2h.63zm-.081 1.802h-.468c-2.456 0-2.784.011-3.807.058-.975.045-1.504.207-1.857.344-.467.182-.8.398-1.15.748-.35.35-.566.683-.748 1.15-.137.353-.3.882-.344 1.857-.047 1.023-.058 1.351-.058 3.807v.468c0 2.456.011 2.784.058 3.807.045.975.207 1.504.344 1.857.182.466.399.8.748 1.15.35.35.683.566 1.15.748.353.137.882.3 1.857.344 1.054.048 1.37.058 4.041.058h.08c2.597 0 2.917-.01 3.96-.058.976-.045 1.505-.207 1.858-.344.466-.182.8-.398 1.15-.748.35-.35.566-.683.748-1.15.137-.353.3-.882.344-1.857.048-1.055.058-1.37.058-4.041v-.08c0-2.597-.01-2.917-.058-3.96-.045-.976-.207-1.505-.344-1.858a3.097 3.097 0 00-.748-1.15 3.098 3.098 0 00-1.15-.748c-.353-.137-.882-.3-1.857-.344-1.023-.047-1.351-.058-3.807-.058zM12 6.865a5.135 5.135 0 110 10.27 5.135 5.135 0 010-10.27zm0 1.802a3.333 3.333 0 100 6.666 3.333 3.333 0 000-6.666zm5.338-3.205a1.2 1.2 0 110 2.4 1.2 1.2 0 010-2.4z"
            clipRule="evenodd"
          />
        </svg>
      );
    case 'twitter':
      return (
        <svg className="size-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg className="size-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-5.2 1.74 2.89 2.89 0 012.31-4.64 2.93 2.93 0 01.88.13V9.4a6.84 6.84 0 00-1-.05A6.33 6.33 0 005 20.1a6.34 6.34 0 0010.86-4.43v-7a8.16 8.16 0 004.77 1.52v-3.4a4.85 4.85 0 01-1-.1z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg className="size-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );
  }
}

export function Footer({ lang, dict, company }: FooterProps) {
  const year = new Date().getFullYear();
  const copyrightEntity = (
    company.legalName?.trim() || 'AL RAYEES SDN. BHD.'
  ).replace(/\.+$/, '');
  const description =
    getLocalizedShortDescription(company, lang) || dict.footer.description;
  const displayAddress = getLocalizedAddress(company, lang);
  const mapsHref = buildGoogleMapsHref(company);
  const phoneHref = buildTelHref(company.phoneNumber);
  const emailHref = buildMailtoHref(company.email);
  const whatsappHref = buildWhatsAppUrl(company.whatsappNumber);
  const workshopWaHref = buildWhatsAppUrl(company.workshopWhatsappNumber);
  const socialLinks = getActiveSocialLinks(company);
  const logoSrc = company.logoDarkUrl?.trim() || siteConfig.brand.logo.onDarkSrc;
  const isCustomDarkLogo = logoSrc !== siteConfig.brand.logo.onDarkSrc;

  // Show WhatsApp line in Footer whenever configured
  const showCustomerWhatsApp = Boolean(whatsappHref && company.whatsappNumber);
  const showSeparateWorkshopWhatsApp =
    Boolean(workshopWaHref && company.workshopWhatsappNumber) &&
    company.workshopWhatsappNumber !== company.whatsappNumber;

  const quickLinks = [
    { href: `/${lang}`, label: dict.nav.home },
    { href: `/${lang}/cars`, label: dict.nav.cars },
    { href: `/${lang}/services`, label: dict.nav.services },
    { href: `/${lang}/about`, label: dict.nav.about },
    { href: `/${lang}/contact`, label: dict.nav.contact },
  ];

  const serviceLinks = [
    {
      href: `/${lang}/services#rental-leasing`,
      label: dict.services.shortTermTitle,
    },
    {
      href: `/${lang}/services#rental-leasing`,
      label: dict.services.longTermTitle,
    },
    {
      href: `/${lang}/services#workshop`,
      label: dict.services.mechanicalTitle,
    },
    {
      href: `/${lang}/services#workshop`,
      label: dict.services.maintenanceTitle,
    },
    {
      href: `/${lang}/services#workshop`,
      label: dict.services.inspectionTitle,
    },
  ];

  return (
    <footer className="mt-auto bg-brand-ink text-white">
      <div className="h-[3px] w-full bg-brand-primary" aria-hidden="true" />
      <div className="brand-silver-divider w-full" aria-hidden="true" />
      <Container className="py-14 md:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand & Social */}
          <div className="md:col-span-4 space-y-5">
            <Link
              href={`/${lang}`}
              className="inline-flex items-center group focus-visible:rounded-2xl"
            >
              {isCustomDarkLogo ? (
                <span className="inline-flex items-center rounded-2xl border border-brand-silver/50 bg-white px-5 py-3.5 shadow-sm">
                  <Image
                    src={logoSrc}
                    alt={siteConfig.brand.logo.alt}
                    width={siteConfig.brand.logo.width}
                    height={siteConfig.brand.logo.height}
                    className="h-20 sm:h-24 w-auto object-contain transition-opacity duration-200 group-hover:opacity-90"
                  />
                </span>
              ) : (
                <Image
                  src={logoSrc}
                  alt={siteConfig.brand.logo.alt}
                  width={siteConfig.brand.logo.onDarkWidth}
                  height={siteConfig.brand.logo.onDarkHeight}
                  className="h-20 sm:h-24 w-auto object-contain transition-opacity duration-200 group-hover:opacity-95"
                />
              )}
            </Link>

            {description && (
              <p className="max-w-sm text-sm sm:text-base leading-relaxed text-white/75">
                {description}
              </p>
            )}

            {socialLinks.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-white/60 mb-3">
                  {dict.footer.followUs}
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  {socialLinks.map((social) => (
                    <a
                      key={social.platform}
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.label}
                      className="flex size-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/80 transition-colors hover:border-brand-accent-on-dark/50 hover:bg-brand-accent hover:text-white"
                    >
                      <SocialIcon platform={social.platform} />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Quick Links */}
          <div className="md:col-span-2">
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

          {/* Services Links */}
          <div className="md:col-span-3">
            <h2 className="font-heading text-base font-bold text-white mb-5">
              {dict.footer.servicesLinks}
            </h2>
            <ul className="space-y-3 text-sm text-white/75">
              {serviceLinks.map((link) => (
                <li key={link.label}>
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
          <div className="md:col-span-3">
            <h2 className="font-heading text-base font-bold text-white mb-5">
              {dict.footer.contactInfo}
            </h2>
            <ul className="space-y-4 text-sm text-white/75">
              {phoneHref && company.phoneNumber && (
                <li className="flex items-start gap-3">
                  <Phone className="size-4 text-brand-accent-on-dark shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <span className="block text-xs font-semibold uppercase tracking-wider text-white/60 mb-0.5">
                      {dict.contact.phone}
                    </span>
                    <a
                      href={phoneHref}
                      dir="ltr"
                      className="inline-block text-white/90 hover:text-brand-accent-on-dark transition-colors"
                    >
                      {company.phoneNumber}
                    </a>
                  </div>
                </li>
              )}

              {showCustomerWhatsApp && whatsappHref && company.whatsappNumber && (
                <li className="flex items-start gap-3">
                  <MessageCircle className="size-4 text-brand-accent-on-dark shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <span className="block text-xs font-semibold uppercase tracking-wider text-white/60 mb-0.5">
                      {dict.cta.whatsapp}
                    </span>
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      dir="ltr"
                      className="inline-block text-white/90 hover:text-brand-accent-on-dark transition-colors"
                    >
                      {company.whatsappNumber}
                    </a>
                  </div>
                </li>
              )}

              {showSeparateWorkshopWhatsApp && workshopWaHref && company.workshopWhatsappNumber && (
                <li className="flex items-start gap-3">
                  <Wrench className="size-4 text-brand-accent-on-dark shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <span className="block text-xs font-semibold uppercase tracking-wider text-white/60 mb-0.5">
                      {dict.footer.workshopPhone}
                    </span>
                    <a
                      href={workshopWaHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      dir="ltr"
                      className="inline-block text-white/90 hover:text-brand-accent-on-dark transition-colors"
                    >
                      {company.workshopWhatsappNumber}
                    </a>
                  </div>
                </li>
              )}

              {emailHref && company.email && (
                <li className="flex items-start gap-3">
                  <Mail className="size-4 text-brand-accent-on-dark shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <span className="block text-xs font-semibold uppercase tracking-wider text-white/60 mb-0.5">
                      {dict.contact.email}
                    </span>
                    <a
                      href={emailHref}
                      dir="ltr"
                      className="inline-block text-white/90 hover:text-brand-accent-on-dark transition-colors break-all"
                    >
                      {company.email}
                    </a>
                  </div>
                </li>
              )}

              {displayAddress && (
                <li className="flex items-start gap-3">
                  <MapPin className="size-4 text-brand-accent-on-dark shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <span className="block text-xs font-semibold uppercase tracking-wider text-white/60 mb-0.5">
                      {dict.footer.address}
                    </span>
                    {mapsHref ? (
                      <a
                        href={mapsHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        dir="ltr"
                        className="inline-block text-white/90 hover:text-brand-accent-on-dark transition-colors underline-offset-4 hover:underline"
                      >
                        {displayAddress}
                      </a>
                    ) : (
                      <span dir="ltr" className="inline-block text-white/90">
                        {displayAddress}
                      </span>
                    )}
                  </div>
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-12 pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-white/65">
          <div className="space-y-1 text-center sm:text-start">
            <p dir="ltr">
              © {year} {copyrightEntity}. All rights reserved.
            </p>
            {company.ssmNumber && (
              <p className="text-xs text-white/55">
                <span dir="ltr">
                  {lang === 'ar'
                    ? `رقم تسجيل SSM: ${company.ssmNumber}`
                    : `SSM Reg. No.: ${company.ssmNumber}`}
                </span>
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            <Link
              href={`/${lang}${siteConfig.legal.refundPolicyPath}`}
              className="hover:text-white transition-colors"
            >
              {dict.footer.refundPolicy}
            </Link>
            <Link
              href={`/${lang}${siteConfig.legal.termsPath}`}
              className="hover:text-white transition-colors"
            >
              {dict.footer.termsOfService}
            </Link>
            <Link
              href={`/${lang}${siteConfig.legal.privacyPath}`}
              className="hover:text-white transition-colors"
            >
              {dict.footer.privacyPolicy}
            </Link>
            <Link
              href={`/${lang}/photo-credits`}
              className="hover:text-white transition-colors"
            >
              {dict.footer.photoCredits}
            </Link>
          </div>
        </div>

        {/* Developer Signature */}
        <div className="mt-5 pt-4 border-t border-white/[0.05] flex items-center justify-center">
          <p
            dir="ltr"
            className="inline-flex items-center gap-1 text-[11px] tracking-wide text-white/40"
          >
            <span>Designed &amp; Developed by</span>
            <a
              href="https://www.corelogic-system.my/"
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-0.5 font-medium text-white/60 hover:text-white/90 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent-on-dark rounded-xs"
            >
              <span>CoreLogic Systems</span>
              <ArrowUpRight
                className="size-2.75 opacity-60 transition-all duration-200 group-hover:opacity-100 group-hover:text-brand-accent-on-dark group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:group-hover:transform-none"
                aria-hidden="true"
              />
            </a>
          </p>
        </div>
      </Container>
    </footer>
  );
}
