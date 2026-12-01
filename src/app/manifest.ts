import type { MetadataRoute } from 'next';
import { getCompanySettings } from '@/lib/company-settings';

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const company = await getCompanySettings();
  return {
    name: company.legalName || company.brandNameEn,
    short_name: company.brandNameEn,
    description:
      company.shortDescriptionEn ||
      `${company.brandNameEn} — car rental, leasing, and certified vehicle repair & maintenance workshop services.`,
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#6c0f10',
    icons: [
      {
        src: '/images/brand/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/images/brand/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/images/brand/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
