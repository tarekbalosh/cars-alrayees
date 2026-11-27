'use client';

import * as React from 'react';
import { Award, Car, Users, ShieldCheck, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

export type StatIconName = 'award' | 'car' | 'users' | 'shield' | 'clock';

const iconMap: Record<StatIconName, React.ComponentType<{ className?: string }>> = {
  award: Award,
  car: Car,
  users: Users,
  shield: ShieldCheck,
  clock: Clock,
};

interface StatCardProps {
  value: number;
  suffix?: string;
  label: string;
  description?: string;
  icon: StatIconName;
  className?: string;
}

export function StatCard({
  value,
  suffix = '',
  label,
  description,
  icon,
  className,
}: StatCardProps) {
  const Icon = iconMap[icon];
  const cardRef = React.useRef<HTMLDivElement>(null);
  const [displayNumber, setDisplayNumber] = React.useState<number>(value);
  const hasAnimatedRef = React.useRef(false);

  React.useEffect(() => {
    const node = cardRef.current;
    if (!node || hasAnimatedRef.current) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
      hasAnimatedRef.current = true;
      return;
    }

    let rafId = 0;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry?.isIntersecting || hasAnimatedRef.current) return;

        hasAnimatedRef.current = true;
        observer.disconnect();

        const duration = 900;
        const startTime = performance.now();

        const tick = (now: number) => {
          const elapsed = now - startTime;
          const progress = Math.min(elapsed / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          const current = Math.max(1, Math.round(eased * value));
          setDisplayNumber(current);
          if (progress < 1) {
            rafId = requestAnimationFrame(tick);
          } else {
            setDisplayNumber(value);
          }
        };

        rafId = requestAnimationFrame(tick);
      },
      { threshold: 0.25 }
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [value]);

  return (
    <div
      ref={cardRef}
      className={cn(
        'flex flex-col items-start rounded-2xl border border-border bg-card p-6 sm:p-7 shadow-[var(--ds-shadow-card)] transition-shadow duration-200 hover:shadow-[var(--ds-shadow-card-hover)]',
        className
      )}
    >
      <div className="mb-5 inline-flex size-12 items-center justify-center rounded-xl bg-brand-accent-soft text-brand-accent-soft-foreground">
        <Icon className="size-6" aria-hidden="true" />
      </div>

      <p
        className="font-heading text-4xl sm:text-5xl font-extrabold tracking-tight text-primary tabular-nums"
        dir="ltr"
      >
        {displayNumber}
        <span className="text-brand-accent">{suffix}</span>
      </p>

      <h3 className="mt-2 font-heading text-lg font-bold text-foreground">
        {label}
      </h3>

      {description && (
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}
    </div>
  );
}
