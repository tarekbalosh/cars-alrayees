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
import {
  getAngleLabel,
  getCarGalleryState,
  getCarImageAlt,
  getCarImageBadgeLabel,
  getCarImageBlurDataUrl,
  getCarImageThumbUrl,
  withCarImageCacheVersion,
} from '@/lib/car-images';
import { CarImagePlaceholder } from '@/components/shared/CarImagePlaceholder';

interface CarGalleryProps {
  carId: string;
  images: CarImage[];
  carTitle: string;
  lang: Locale;
}

export function CarGallery({ carId, images, carTitle, lang }: CarGalleryProps) {
  const [api, setApi] = React.useState<CarouselApi>();
  const [current, setCurrent] = React.useState(0);
  const isRtl = lang === 'ar';

  const {
    images: scopedImages,
    hasImages,
    showNavigation,
    showThumbnails,
  } = React.useMemo(() => getCarGalleryState(carId, images), [carId, images]);

  React.useEffect(() => {
    if (!api) return;

    const onSelect = () => setCurrent(api.selectedScrollSnap());
    onSelect();
    api.on('select', onSelect);
    api.on('reInit', onSelect);
    return () => {
      api.off('select', onSelect);
      api.off('reInit', onSelect);
    };
  }, [api]);

  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (!api || !showNavigation) return;

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        if (isRtl) {
          api.scrollPrev();
        } else {
          api.scrollNext();
        }
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        if (isRtl) {
          api.scrollNext();
        } else {
          api.scrollPrev();
        }
      }
    },
    [api, isRtl, showNavigation]
  );

  if (!hasImages) {
    return (
      <div className="space-y-4">
        <div className="relative aspect-[16/11] w-full overflow-hidden rounded-2xl border border-border bg-surface-subtle">
          <CarImagePlaceholder carTitle={carTitle} lang={lang} />
        </div>
      </div>
    );
  }

  return (
    <div
      className="space-y-4 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-2xl"
      tabIndex={showNavigation ? 0 : undefined}
      onKeyDown={handleKeyDown}
      role="region"
      aria-roledescription="carousel"
      aria-label={lang === 'ar' ? `معرض صور ${carTitle}` : `${carTitle} photo gallery`}
    >
      <Carousel
        setApi={setApi}
        opts={{
          direction: isRtl ? 'rtl' : 'ltr',
          align: 'start',
          loop: showNavigation,
        }}
        className="w-full relative group"
      >
        <CarouselContent>
          {scopedImages.map((image, idx) => {
            const altText = getCarImageAlt(image, carTitle, lang);
            const isFirst = idx === 0;
            return (
              <CarouselItem key={image.id}>
                <div className="relative aspect-[16/11] w-full overflow-hidden rounded-2xl border border-border bg-surface-subtle">
                  <Image
                    src={withCarImageCacheVersion(image.url, image)}
                    alt={altText}
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                    placeholder="blur"
                    blurDataURL={getCarImageBlurDataUrl(image)}
                    preload={isFirst}
                    loading={isFirst ? undefined : 'lazy'}
                  />
                  {(() => {
                    const badgeLabel = getCarImageBadgeLabel(image, lang);
                    return badgeLabel ? (
                      <span className="pointer-events-none absolute top-3 end-3 z-10 rounded-full border border-border/70 bg-background/90 px-2.5 py-1 text-[11px] font-semibold text-foreground/85 backdrop-blur-xs shadow-2xs">
                        {badgeLabel}
                      </span>
                    ) : null;
                  })()}
                  <span className="sr-only">{getAngleLabel(image.angle, lang)}</span>
                </div>
              </CarouselItem>
            );
          })}
        </CarouselContent>

        {showNavigation && (
          <div className="pointer-events-none absolute inset-x-3 top-1/2 -translate-y-1/2 flex justify-between">
            <CarouselPrevious className="pointer-events-auto static translate-y-0 bg-background/90 hover:bg-background shadow-sm" />
            <CarouselNext className="pointer-events-auto static translate-y-0 bg-background/90 hover:bg-background shadow-sm" />
          </div>
        )}
      </Carousel>

      {showThumbnails && (
        <div className="flex gap-3 overflow-x-auto pb-1 snap-x">
          {scopedImages.map((image, index) => {
            const altText = getCarImageAlt(image, carTitle, lang);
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
                  src={withCarImageCacheVersion(getCarImageThumbUrl(image.url), image)}
                  alt={altText}
                  fill
                  sizes="96px"
                  loading="lazy"
                  placeholder="blur"
                  blurDataURL={getCarImageBlurDataUrl(image)}
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      )}

      {(() => {
        const activeImage = scopedImages[current] ?? scopedImages[0];
        if (
          !activeImage?.attributionRequired ||
          (!activeImage.author && !activeImage.license)
        ) {
          return null;
        }
        return (
          <p className="text-[11px] leading-relaxed text-muted-foreground flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span>{lang === 'ar' ? 'مصدر الصورة:' : 'Photo credit:'}</span>
            {activeImage.author && (
              <span className="font-medium text-foreground/80">
                {activeImage.author}
              </span>
            )}
            {activeImage.license && (
              <>
                <span aria-hidden="true">·</span>
                <span>{activeImage.license}</span>
              </>
            )}
            {activeImage.sourceUrl && (
              <>
                <span aria-hidden="true">·</span>
                <a
                  href={activeImage.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-2 hover:text-primary transition-colors"
                >
                  {lang === 'ar' ? 'رابط المصدر' : 'View source'}
                </a>
              </>
            )}
          </p>
        );
      })()}
    </div>
  );
}
