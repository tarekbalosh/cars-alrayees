import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Locale } from '@/i18n/config';

export interface AdminPaginationLabels {
  previous: string;
  next: string;
  pageOf: string;
  showing: string;
}

interface AdminPaginationProps {
  basePath: string;
  lang: Locale;
  page: number;
  pageSize: number;
  total: number;
  labels: AdminPaginationLabels;
}

export function AdminPagination({
  basePath,
  lang,
  page,
  pageSize,
  total,
  labels,
}: AdminPaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (totalPages <= 1) {
    return null;
  }

  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const isRtl = lang === 'ar';
  const PrevIcon = isRtl ? ChevronRight : ChevronLeft;
  const NextIcon = isRtl ? ChevronLeft : ChevronRight;

  const pageLabel = labels.pageOf
    .replace('{page}', String(page))
    .replace('{totalPages}', String(totalPages));
  const showingLabel = labels.showing
    .replace('{from}', String(from))
    .replace('{to}', String(to))
    .replace('{total}', String(total));

  const hasPrev = page > 1;
  const hasNext = page < totalPages;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 px-4 py-3 text-xs sm:text-sm text-muted-foreground">
      <div className="flex items-center gap-2 tabular-nums">
        <span>{showingLabel}</span>
        <span aria-hidden="true">·</span>
        <span className="font-medium text-foreground">{pageLabel}</span>
      </div>

      <div className="flex items-center gap-2">
        {hasPrev ? (
          <Button variant="outline" size="sm" asChild className="gap-1.5">
            <Link href={`${basePath}?page=${page - 1}`}>
              <PrevIcon className="size-4" aria-hidden="true" />
              <span>{labels.previous}</span>
            </Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled className="gap-1.5">
            <PrevIcon className="size-4" aria-hidden="true" />
            <span>{labels.previous}</span>
          </Button>
        )}

        {hasNext ? (
          <Button variant="outline" size="sm" asChild className="gap-1.5">
            <Link href={`${basePath}?page=${page + 1}`}>
              <span>{labels.next}</span>
              <NextIcon className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled className="gap-1.5">
            <span>{labels.next}</span>
            <NextIcon className="size-4" aria-hidden="true" />
          </Button>
        )}
      </div>
    </div>
  );
}
