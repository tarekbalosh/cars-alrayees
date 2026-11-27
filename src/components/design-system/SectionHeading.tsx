import * as React from 'react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: 'start' | 'center';
  action?: React.ReactNode;
  inverted?: boolean;
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'start',
  action,
  inverted = false,
  className,
}: SectionHeadingProps) {
  const isCentered = align === 'center';

  return (
    <div
      className={cn(
        'mb-10 md:mb-12 flex flex-col gap-4',
        isCentered
          ? 'items-center text-center max-w-2xl mx-auto'
          : 'sm:flex-row sm:items-end sm:justify-between text-start',
        className
      )}
    >
      <div className={cn('space-y-3', !isCentered && 'max-w-2xl')}>
        {eyebrow && (
          <Badge variant={inverted ? 'dark' : 'accent'} className="px-3 py-1">
            {eyebrow}
          </Badge>
        )}
        <h2
          className={cn(
            'font-heading text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight leading-tight',
            inverted ? 'text-white' : 'text-foreground'
          )}
        >
          {title}
        </h2>
        {description && (
          <p
            className={cn(
              'text-base sm:text-lg leading-relaxed',
              inverted ? 'text-white/80' : 'text-muted-foreground'
            )}
          >
            {description}
          </p>
        )}
      </div>
      {action && !isCentered && <div className="shrink-0">{action}</div>}
    </div>
  );
}
