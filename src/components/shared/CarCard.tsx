import Link from 'next/link';
import Image from 'next/image';
import {
  Users,
  Briefcase,
  Fuel,
  Settings,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { CarWithDetails } from '@/core/domain';
import type { Dictionary, Locale } from '@/i18n';
import { TRANSMISSION_LABELS, FUEL_TYPE_LABELS } from '@/lib/constants';
import {
  getCarImageAlt,
  getCarImageBadgeLabel,
  selectCarCardImage,
  withCarImageCacheVersion,
} from '@/lib/car-images';
import { CarImagePlaceholder } from '@/components/shared/CarImagePlaceholder';

interface CarCardProps {
  car: CarWithDetails;
  dict: Dictionary;
  lang: Locale;
}

export function CarCard({ car, dict, lang }: CarCardProps) {
  const safeLang: Locale = lang === 'ar' ? 'ar' : 'en';
  const cardImage = selectCarCardImage(car.id, car.images);
  const badgeLabel = getCarImageBadgeLabel(cardImage, safeLang);
  const carTitle = `${car.brand} ${car.model} ${car.year}`;
  const imageAlt = cardImage
    ? getCarImageAlt(cardImage, carTitle, safeLang)
    : carTitle;
  const transmissionLabel =
    TRANSMISSION_LABELS[safeLang][car.transmission] ?? car.transmission;
  const fuelTypeLabel =
    FUEL_TYPE_LABELS[safeLang][car.fuelType] ?? car.fuelType;
  const categoryName =
    safeLang === 'ar' ? car.category?.nameAr : car.category?.nameEn;
  const isRtl = safeLang === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <Card className="p-0 gap-0 group flex flex-col h-full transition-all duration-200 hover:shadow-[var(--ds-shadow-card-hover)] hover:border-primary/25">
      {/* Fixed aspect-ratio media */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-subtle">
        {cardImage ? (
          <>
            <Image
              src={withCarImageCacheVersion(cardImage.thumbUrl, cardImage)}
              alt={imageAlt}
              fill
              loading="lazy"
              placeholder="blur"
              blurDataURL={cardImage.blurDataUrl}
              sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
            {badgeLabel && (
              <span className="pointer-events-none absolute bottom-2.5 start-3 z-10 rounded-full border border-border/70 bg-background/90 px-2 py-0.5 text-[10px] font-semibold text-foreground/85 backdrop-blur-xs shadow-2xs">
                {badgeLabel}
              </span>
            )}
          </>
        ) : (
          <CarImagePlaceholder carTitle={carTitle} lang={lang} />
        )}

        {/* Top badges */}
        <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2 z-10">
          {categoryName ? (
            <Badge
              variant="secondary"
              className="bg-background/90 text-foreground backdrop-blur-xs shadow-2xs"
            >
              {categoryName}
            </Badge>
          ) : (
            <span />
          )}

          <Badge variant={car.isAvailable ? 'success' : 'destructive'}>
            {car.isAvailable ? dict.cars.available : dict.cars.unavailable}
          </Badge>
        </div>

        {!car.isAvailable && (
          <div
            className="absolute inset-0 bg-foreground/35 backdrop-blur-[1px]"
            aria-hidden="true"
          />
        )}
      </div>

      {/* Body */}
      <CardContent className="p-5 flex-1 flex flex-col gap-4">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-heading text-lg font-bold tracking-tight text-foreground group-hover:text-primary transition-colors line-clamp-1">
              {car.brand} {car.model}
            </h3>
            <span className="shrink-0 rounded-md bg-secondary px-2 py-0.5 text-xs font-semibold text-secondary-foreground tabular-nums">
              {car.year}
            </span>
          </div>
        </div>

        {/* Specifications */}
        <div className="grid grid-cols-2 gap-2.5 mt-auto">
          <div className="flex items-center gap-2 rounded-lg bg-surface-subtle px-2.5 py-2 text-xs font-medium text-muted-foreground border border-border/60">
            <Users className="size-3.5 text-primary shrink-0" aria-hidden="true" />
            <span className="truncate">
              {car.seats} {dict.carDetails.seats}
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-surface-subtle px-2.5 py-2 text-xs font-medium text-muted-foreground border border-border/60">
            <Briefcase className="size-3.5 text-primary shrink-0" aria-hidden="true" />
            <span className="truncate">
              {car.luggageCapacity} {dict.carDetails.luggage}
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-surface-subtle px-2.5 py-2 text-xs font-medium text-muted-foreground border border-border/60">
            <Settings className="size-3.5 text-primary shrink-0" aria-hidden="true" />
            <span className="truncate">{transmissionLabel}</span>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-surface-subtle px-2.5 py-2 text-xs font-medium text-muted-foreground border border-border/60">
            <Fuel className="size-3.5 text-primary shrink-0" aria-hidden="true" />
            <span className="truncate">{fuelTypeLabel}</span>
          </div>
        </div>
      </CardContent>

      {/* Aligned Price & CTA Footer */}
      <CardFooter className="p-5 pt-4 flex items-center justify-between gap-3 bg-surface-subtle/50 border-t border-border">
        <div className="min-w-0">
          {car.pricing ? (
            <>
              <div className="flex items-baseline gap-1 tabular-nums">
                <span className="font-heading text-xl font-extrabold text-primary">
                  {Number(car.pricing.dailyRate).toLocaleString()}
                </span>
                <span className="text-xs font-bold text-muted-foreground">
                  {dict.common.currency}
                </span>
              </div>
              <span className="block text-xs text-muted-foreground">
                {dict.cars.perDay}
              </span>
            </>
          ) : (
            <span className="text-sm font-semibold text-primary">
              {dict.carDetails.inquireWhatsApp}
            </span>
          )}
        </div>

        <Button
          asChild
          size="sm"
          variant={car.isAvailable ? 'default' : 'secondary'}
          className="shrink-0"
        >
          <Link href={`/${lang}/cars/${car.slug}`}>
            <span>{dict.cars.viewDetails}</span>
            <ArrowIcon className="size-4" aria-hidden="true" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
