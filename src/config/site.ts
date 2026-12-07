import type { Locale } from '@/i18n/config';

/**
 * Centralized site identity, contact details, social links, and placeholder stats.
 *
 * TODO (Before Launch):
 * Confirm or replace every value marked with TODO below with verified production data.
 */
export const siteConfig = {
  brand: {
    nameEn: 'AL RAYEES SDN. BHD.',
    nameAr: 'AL RAYEES SDN. BHD.',
    shortEn: 'AR',
    shortAr: 'AR',
    logo: {
      src: '/images/brand/al-rayees-sdn-logo.webp',
      navSrc: '/images/brand/al-rayees-sdn-logo-nav.webp',
      onDarkSrc: '/images/brand/al-rayees-sdn-logo-on-dark.webp',
      markSrc: '/images/brand/al-rayees-sdn-mark.webp',
      ogImage: '/images/brand/og-sdn-image.png',
      alt: 'AL RAYEES SDN. BHD.',
      width: 900,
      height: 425,
      navWidth: 360,
      navHeight: 96,
      onDarkWidth: 560,
      onDarkHeight: 292,
      markSize: 256,
    },
  },

  /**
   * TODO: Replace placeholder contact details with official company info before publishing.
   */
  contact: {
    phoneDisplay: '+601168206810',
    phoneHref: 'tel:+601168206810',
    whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim() || '601168206810',
    workshopWhatsappDisplay: '',
    workshopWhatsappNumber: '',
    email: 'info@alrayeesmy.com',
    emailHref: 'mailto:info@alrayeesmy.com',
    address: {
      shortEn: '373, Jln Ampang, Desa Pahlawan, 55000 Kuala Lumpur',
      shortAr: '373, Jln Ampang, Desa Pahlawan, 55000 Kuala Lumpur',
      fullEn:
        '373, Jln Ampang, Desa Pahlawan, 55000 Kuala Lumpur, Wilayah Persekutuan Kuala Lumpur',
      fullAr:
        '373, Jln Ampang, Desa Pahlawan, 55000 Kuala Lumpur, Wilayah Persekutuan Kuala Lumpur',
    },
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=373%2C+Jln+Ampang%2C+Desa+Pahlawan%2C+55000+Kuala+Lumpur%2C+Wilayah+Persekutuan+Kuala+Lumpur',
    businessHours: {
      en: [
        'Monday - Friday: 9:00 AM - 6:00 PM', // TODO: Confirm working hours
        'Saturday: 9:00 AM - 2:00 PM',
      ],
      ar: [
        'الاثنين - الجمعة: 9:00 صباحاً - 6:00 مساءً', // TODO: Confirm working hours
        'السبت: 9:00 صباحاً - 2:00 مساءً',
      ],
    },
  },

  /**
   * TODO: Replace '#' placeholders with official social media URLs before launch.
   */
  social: {
    facebook: '#', // TODO: Add official Facebook page URL
    instagram: '#', // TODO: Add official Instagram profile URL
    twitter: '#', // TODO: Add official X/Twitter profile URL
  },

  legal: {
    refundPolicyPath: '/refund-policy',
    privacyPath: '/privacy',
    termsPath: '/terms',
  },

  /**
   * Current placeholder stats from the existing About Us page.
   * TODO: Verify or replace these figures with real, audited company numbers before publishing.
   */
  aboutStats: [
    {
      id: 'experience',
      numericValue: 10,
      suffix: '+',
      displayValue: '10+', // TODO: Confirm actual years of experience
      icon: 'award' as const,
      label: {
        en: 'Years Experience',
        ar: 'سنوات من الخبرة',
      },
      description: {
        en: 'Serving drivers, travelers, and businesses across Malaysia',
        ar: 'خبرة متواصلة في خدمة السائقين والمسافرين والشركات في ماليزيا',
      },
    },
    {
      id: 'fleet',
      numericValue: 50,
      suffix: '+',
      displayValue: '50+', // TODO: Confirm actual fleet size
      icon: 'car' as const,
      label: {
        en: 'Vehicles in Fleet',
        ar: 'سيارة في الأسطول',
      },
      description: {
        en: 'Economy, sedan, SUV, and executive vehicles maintained in-house',
        ar: 'تشكيلة متنوعة من السيارات الاقتصادية والعائلية والتنفيذية المصانة داخلياً',
      },
    },
    {
      id: 'clients',
      numericValue: 10,
      suffix: 'k+',
      displayValue: '10k+', // TODO: Confirm actual client count
      icon: 'users' as const,
      label: {
        en: 'Happy Clients',
        ar: 'عميل سعيد',
      },
      description: {
        en: 'Trusted for car rentals, corporate leasing, and workshop care',
        ar: 'ثقة متواصلة في تأجير السيارات والتأجير طويل الأجل وخدمات الورشة',
      },
    },
  ],

  /**
   * Local optimized marketing banner images bundled in /public/images/seed/.
   * Individual vehicle photos are NEVER substituted with a shared fallback;
   * vehicles without photos render CarImagePlaceholder ("Photos coming soon").
   */
  images: {
    hero: '/images/seed/car-front.webp', // TODO: Replace with high-res original hero vehicle photo
    aboutHero: '/images/seed/car-side.webp', // TODO: Replace with original About Us banner photo
    aboutStory: '/images/seed/car-interior.webp', // TODO: Replace with original fleet/team photo
  },
} as const;

export function getBrandName(lang: Locale): string {
  return lang === 'ar' ? siteConfig.brand.nameAr : siteConfig.brand.nameEn;
}

export function getWhatsAppHref(message?: string): string {
  const digits = siteConfig.contact.whatsappNumber.replace(/[^\d]/g, '');
  if (!message) {
    return `https://wa.me/${digits}`;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function getWorkshopWhatsAppHref(message?: string): string {
  const source =
    siteConfig.contact.workshopWhatsappNumber || siteConfig.contact.whatsappNumber;
  const digits = source.replace(/[^\d]/g, '');
  if (!message) {
    return `https://wa.me/${digits}`;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
