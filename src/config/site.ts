import type { Locale } from '@/i18n/config';

/**
 * Centralized site identity, contact details, social links, and placeholder stats.
 *
 * TODO (Before Launch):
 * Confirm or replace every value marked with TODO below with verified production data.
 */
export const siteConfig = {
  brand: {
    nameEn: 'Car Rental Platform',
    nameAr: 'منصة تاجير سيارات',
    shortEn: 'CR',
    shortAr: 'س',
  },

  /**
   * TODO: Replace placeholder contact details with official company info before publishing.
   */
  contact: {
    phoneDisplay: '+601169397149', // TODO: Confirm official phone number
    phoneHref: 'tel:+601169397149',
    whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '601169397149', // TODO: Set NEXT_PUBLIC_WHATSAPP_NUMBER in .env
    email: 'info@gmail.com', // TODO: Replace with official company email
    emailHref: 'mailto:info@gmail.com',
    address: {
      shortEn: 'Kuala Lumpur, Malaysia', // TODO: Confirm office city/address
      shortAr: 'كوالالمبور، ماليزيا',
      fullEn: '123 Business Avenue, KLCC, 50450 Kuala Lumpur, Malaysia', // TODO: Replace with actual street address
      fullAr: '123 شارع الأعمال، KLCC، 50450 كوالالمبور، ماليزيا',
    },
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

  /**
   * TODO: Link to real legal pages once Privacy Policy & Terms of Service routes are created.
   */
  legal: {
    privacyHref: '#privacy', // TODO: Replace with actual Privacy Policy URL
    termsHref: '#terms', // TODO: Replace with actual Terms of Service URL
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
        en: 'Serving travelers and residents across Malaysia',
        ar: 'خبرة متواصلة في خدمة المسافرين والمقيمين في ماليزيا',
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
        en: 'Economy, sedan, SUV, luxury, and sports categories',
        ar: 'تشكيلة متنوعة تشمل الاقتصادية والعائلية والفاخرة والرياضية',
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
        en: 'Seamless bookings for business and leisure trips',
        ar: 'حجوزات سلسة لرحلات العمل والسياحة',
      },
    },
  ],

  /**
   * Local optimized images bundled in /public/images/seed/.
   * TODO: Replace with original branded photography for hero, About Us, and fallback car thumbnails.
   */
  images: {
    hero: '/images/seed/car-front.webp', // TODO: Replace with high-res original hero vehicle photo
    aboutHero: '/images/seed/car-side.webp', // TODO: Replace with original About Us banner photo
    aboutStory: '/images/seed/car-interior.webp', // TODO: Replace with original fleet/team photo
    carFallback: '/images/seed/car-front.webp', // Fallback when a car has no uploaded image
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
