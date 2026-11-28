import { CameraOff } from 'lucide-react';
import type { Locale } from '@/i18n/config';
import { cn } from '@/lib/utils';

interface CarImagePlaceholderProps {
  carTitle: string;
  lang: Locale;
  compact?: boolean;
  className?: string;
}

/**
 * Neutral, clearly-labeled placeholder shown when a vehicle has no verified photos yet.
 * Never substitutes photographs of a different car.
 */
export function CarImagePlaceholder({
  carTitle,
  lang,
  compact = false,
  className,
}: CarImagePlaceholderProps) {
  const label = lang === 'ar' ? 'الصور قريبًا' : 'Photos coming soon';
  const subLabel =
    lang === 'ar'
      ? 'جاري تجهيز صور حقيقية لهذه السيارة'
      : 'Authentic vehicle photos are being prepared';

  return (
    <div
      role="img"
      aria-label={`${carTitle} — ${label}`}
      className={cn(
        'flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-surface-subtle via-muted/60 to-surface-subtle text-center select-none',
        compact ? 'gap-1.5 p-3' : 'gap-3 p-6',
        className
      )}
    >
      <div
        className={cn(
          'flex items-center justify-center rounded-2xl border border-primary/15 bg-background/80 text-primary shadow-2xs',
          compact ? 'size-9' : 'size-14'
        )}
      >
        <CameraOff className={compact ? 'size-4' : 'size-6'} aria-hidden="true" />
      </div>

      <div className="space-y-1 max-w-xs">
        <p
          className={cn(
            'font-heading font-bold text-foreground',
            compact ? 'text-xs' : 'text-base sm:text-lg'
          )}
        >
          {label}
        </p>
        {!compact && (
          <>
            <p className="text-xs sm:text-sm font-medium text-primary/85">
              {carTitle}
            </p>
            <p className="text-xs text-muted-foreground">{subLabel}</p>
          </>
        )}
      </div>
    </div>
  );
}
