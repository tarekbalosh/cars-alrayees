import * as React from 'react';
import { cn } from '@/lib/utils';

interface SectionProps extends React.HTMLAttributes<HTMLElement> {
  tone?: 'default' | 'subtle' | 'dark';
  spacing?: 'sm' | 'md' | 'lg' | 'none';
}

const toneClasses = {
  default: 'bg-background text-foreground',
  subtle: 'bg-surface-subtle text-foreground border-y border-border/60',
  dark: 'bg-primary text-primary-foreground',
} as const;

const spacingClasses = {
  none: '',
  sm: 'py-12 md:py-16',
  md: 'py-16 md:py-20',
  lg: 'py-20 md:py-24',
} as const;

export function Section({
  tone = 'default',
  spacing = 'md',
  className,
  ...props
}: SectionProps) {
  return (
    <section
      className={cn(toneClasses[tone], spacingClasses[spacing], className)}
      {...props}
    />
  );
}
