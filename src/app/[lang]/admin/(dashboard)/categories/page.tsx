import { getCategories } from './actions';
import { getDictionary, type Locale } from '@/i18n';
import { CategoriesManager } from './CategoriesManager';

export default async function CategoriesPage({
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
  const copy = dict.admin.categories;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          {copy.title}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">{copy.subtitle}</p>
      </div>

      <CategoriesManager
        categories={categories}
        copy={copy}
        bilingualCopy={dict.admin.bilingual}
      />
    </div>
  );
}
