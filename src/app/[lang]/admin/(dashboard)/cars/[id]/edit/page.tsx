import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { prisma } from '@/infrastructure/database/prisma';
import { Button } from '@/components/ui/button';
import { CarForm, type CarFormInitialData } from '../../CarForm';
import { getCarById } from '../../actions';
import { getDictionary, type Locale } from '@/i18n';

export default async function EditCarPage({
  params,
}: {
  params: Promise<{ lang: string; id: string }>;
}) {
  const { lang, id } = await params;
  const locale: Locale = lang === 'ar' ? 'ar' : 'en';

  const [categories, car, dict] = await Promise.all([
    prisma.category.findMany({
      select: { id: true, nameEn: true, nameAr: true },
      orderBy: { createdAt: 'desc' },
    }),
    getCarById(id),
    getDictionary(locale),
  ]);

  if (!car) {
    notFound();
  }

  const copy = dict.admin.cars;
  const BackIcon = locale === 'ar' ? ArrowRight : ArrowLeft;

  const initialData: CarFormInitialData = {
    id: car.id,
    brand: car.brand,
    model: car.model,
    year: car.year,
    slug: car.slug,
    categoryId: car.categoryId,
    descriptionEn: car.descriptionEn,
    descriptionAr: car.descriptionAr,
    transmission: car.transmission,
    fuelType: car.fuelType,
    seats: car.seats,
    doors: car.doors,
    engine: car.engine,
    luggageCapacity: car.luggageCapacity,
    isAvailable: car.isAvailable,
    pricing: car.pricing
      ? {
          dailyRate: Number(car.pricing.dailyRate),
          weeklyRate: Number(car.pricing.weeklyRate),
          monthlyRate: Number(car.pricing.monthlyRate),
          securityDeposit: Number(car.pricing.securityDeposit),
        }
      : null,
    images: car.images.map((img) => ({
      id: img.id,
      carId: img.carId,
      url: img.url,
      publicId: img.publicId,
      altEn: img.altEn,
      altAr: img.altAr,
      angle: img.angle,
      sortOrder: img.sortOrder,
      isPrimary: img.isPrimary,
      isIllustrative: img.isIllustrative,
      source: img.source,
      author: img.author,
      license: img.license,
      sourceUrl: img.sourceUrl,
      attributionRequired: img.attributionRequired,
      blurDataUrl: img.blurDataUrl,
    })),
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {copy.editTitle}: {car.brand} {car.model}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {copy.editSubtitle}
          </p>
        </div>
        <Button variant="outline" size="sm" asChild className="gap-1.5">
          <Link href={`/${locale}/admin/cars`}>
            <BackIcon className="size-4" aria-hidden="true" />
            <span>{copy.backToCars}</span>
          </Link>
        </Button>
      </div>

      <div className="bg-card border border-border/70 rounded-xl shadow-xs p-5 sm:p-6">
        <CarForm
          categories={categories}
          lang={locale}
          initialData={initialData}
          copy={copy.form}
          bilingualCopy={dict.admin.bilingual}
          availableLabel={copy.available}
          unavailableLabel={copy.unavailable}
        />
      </div>
    </div>
  );
}
