import { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/constants';
import { getCachedSitemapCars } from '@/lib/cached-catalog';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let cars: Array<{ slug: string; updatedAt: Date }> = [];
  try {
    cars = await getCachedSitemapCars();
  } catch (error) {
    console.warn('Failed to fetch cars for sitemap during build. Skipping dynamic car routes.', error);
  }
  const locales = ['en', 'ar'];
  
  const routes = [
    '',
    '/cars',
    '/about',
    '/services',
    '/contact',
    '/refund-policy',
    '/terms',
    '/privacy',
    '/photo-credits',
  ].flatMap((route) =>
    locales.map((locale) => ({
      url: `${SITE_URL}/${locale}${route}`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: route === '' ? 1 : 0.8,
    }))
  );

  const carRoutes = cars.flatMap(car => 
    locales.map(locale => ({
      url: `${SITE_URL}/${locale}/cars/${car.slug}`,
      lastModified: car.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    }))
  );

  return [...routes, ...carRoutes];
}
