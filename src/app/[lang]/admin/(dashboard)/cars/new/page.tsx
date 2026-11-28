import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getCategories } from '../../categories/actions';
import { CarForm } from '../CarForm';
import { getDictionary, type Locale } from '@/i18n';

export default async function NewCarPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale: Locale = lang === 'ar' ? 'ar' : 'en';
  const [categories, dict] = await Promise.all([
    getCategories(),
    getDictionary(locale),
  ]);
  const copy = dict.admin.cars;
  const BackIcon = locale === 'ar' ? ArrowRight : ArrowLeft;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {copy.addNewTitle}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {copy.addNewSubtitle}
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
          copy={copy.form}
          bilingualCopy={dict.admin.bilingual}
          availableLabel={copy.available}
          unavailableLabel={copy.unavailable}
        />
      </div>
    </div>
  );
}
