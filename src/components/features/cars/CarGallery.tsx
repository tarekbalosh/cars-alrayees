'use client';

import * as React from 'react';
import Image from 'next/image';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from '@/components/ui/carousel';
import type { CarImage } from '@/core/domain';
import type { Locale } from '@/i18n';
import { cn } from '@/lib/utils';
import { siteConfig } from '@/config/site';

interface CarGalleryProps {
  images: CarImage[];
  brand: string;
  lang: Locale;
}

export function CarGallery({ images, brand, lang }: CarGalleryProps) {
  const [api, setApi] = React.useState<CarouselApi>();
  const [current, setCurrent] = React.useState(0);
  const isRtl = lang === 'ar';

  React.useEffect(() => {
    if (!api) return;

    const onSelect = () => setCurrent(api.selectedScrollSnap());
    api.on('select', onSelect);
    api.on('reInit', onSelect);
    return () => {
      api.off('select', onSelect);
      api.off('reInit', onSelect);
    };
  }, [api]);

  const fallbackImages = [
    {
      id: 'fallback-0',
      url: siteConfig.images.carFallback,
      isPrimary: true,
      altAr: `${brand} - صورة 1`,
      altEn: `${brand} - Image 1`,
    },
  ];

  const displayImages = images.length > 0 ? images : fallbackImages;

  return (
    <div className="space-y-4">
      <Carousel
        setApi={setApi}
        opts={{
          direction: isRtl ? 'rtl' : 'ltr',
          align: 'start',
          loop: displayImages.length > 1,
        }}
        className="w-full relative group"
      >
        <CarouselContent>
          {displayImages.map((image, idx) => {
            const altText =
              lang === 'ar' ? image.altAr || brand : image.altEn || brand;
            return (
              <CarouselItem key={image.id}>
                <div className="relative aspect-[16/11] w-full overflow-hidden rounded-2xl border border-border bg-surface-subtle">
                  <Image
                    src={image.url}
                    alt={altText}
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                    priority={image.isPrimary || idx === 0}
                  />
                </div>
              </CarouselItem>
            );
          })}
        </CarouselContent>

        {displayImages.length > 1 && (
          <div className="pointer-events-none absolute inset-x-3 top-1/2 -translate-y-1/2 flex justify-between">
            <CarouselPrevious className="pointer-events-auto static translate-y-0 bg-background/90 hover:bg-background shadow-sm" />
            <CarouselNext className="pointer-events-auto static translate-y-0 bg-background/90 hover:bg-background shadow-sm" />
          </div>
        )}
      </Carousel>

      {displayImages.length > 1 && (
        <div className="flex gap-3 overflow-x-auto pb-1 snap-x">
          {displayImages.map((image, index) => {
            const altText =
              lang === 'ar'
                ? image.altAr || `${brand} - صورة ${index + 1}`
                : image.altEn || `${brand} - Image ${index + 1}`;
            return (
              <button
                key={image.id}
                type="button"
                aria-label={altText}
                aria-pressed={current === index}
                onClick={() => api?.scrollTo(index)}
                className={cn(
                  'relative aspect-[4/3] w-20 sm:w-24 shrink-0 snap-center overflow-hidden rounded-xl border bg-surface-subtle transition-all cursor-pointer',
                  current === index
                    ? 'border-primary ring-2 ring-primary ring-offset-2 ring-offset-background opacity-100'
                    : 'border-border opacity-60 hover:opacity-100'
                )}
              >
                <Image
                  src={image.url}
                  alt={altText}
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
