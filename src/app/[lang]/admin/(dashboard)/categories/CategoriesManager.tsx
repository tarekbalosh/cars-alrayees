'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { BilingualField } from '@/components/admin/BilingualField';
import type { Dictionary } from '@/i18n';
import { createCategory, deleteCategory } from './actions';

interface CategoryItem {
  id: string;
  nameEn: string;
  nameAr: string;
  _count: { cars: number };
}

interface CategoriesManagerProps {
  categories: CategoryItem[];
  copy: Dictionary['admin']['categories'];
  bilingualCopy: Dictionary['admin']['bilingual'];
}

export function CategoriesManager({
  categories,
  copy,
  bilingualCopy,
}: CategoriesManagerProps) {
  const router = useRouter();
  const [nameEn, setNameEn] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [formResetKey, setFormResetKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isCreating, startCreateTransition] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData();
    formData.set('nameEn', nameEn.trim());
    formData.set('nameAr', nameAr.trim());

    startCreateTransition(async () => {
      try {
        const res = await createCategory(formData);
        if (!res.ok) {
          setError(
            res.errorCode === 'MISSING_FIELDS'
              ? copy.errorMissingFields
              : copy.errorGeneric
          );
          return;
        }
        setNameEn('');
        setNameAr('');
        setFormResetKey((k) => k + 1);
        router.refresh();
      } catch {
        setError(copy.errorGeneric);
      }
    });
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(copy.confirmDelete)) return;
    setError(null);
    setDeletingId(id);

    try {
      const res = await deleteCategory(id);
      if (!res.ok) {
        setError(
          res.errorCode === 'CATEGORY_HAS_CARS'
            ? copy.errorHasCars
            : copy.errorGeneric
        );
        return;
      }
      router.refresh();
    } catch {
      setError(copy.errorGeneric);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive-soft p-3.5 text-sm font-medium text-destructive-soft-foreground"
        >
          {error}
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-1">
          <div className="bg-card border border-border/70 rounded-xl shadow-xs p-6">
            <h2 className="text-lg font-bold mb-4">{copy.addTitle}</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <BilingualField
                key={formResetKey}
                idPrefix="category-name"
                fieldType="name"
                nameEn="nameEn"
                nameAr="nameAr"
                labelEn={copy.nameEn}
                labelAr={copy.nameAr}
                placeholderEn={copy.nameEnPlaceholder}
                placeholderAr={copy.nameArPlaceholder}
                valueEn={nameEn}
                valueAr={nameAr}
                onChangeEn={setNameEn}
                onChangeAr={setNameAr}
                requiredEn
                requiredAr
                disabled={isCreating}
                copy={bilingualCopy}
              />
              <Button type="submit" className="w-full" disabled={isCreating}>
                {isCreating ? copy.saving : copy.saveCategory}
              </Button>
            </form>
          </div>
        </div>

        <div className="md:col-span-2">
          <div className="bg-card border border-border/70 rounded-xl shadow-xs overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{copy.colNameEn}</TableHead>
                  <TableHead>{copy.colNameAr}</TableHead>
                  <TableHead>{copy.colCarsCount}</TableHead>
                  <TableHead className="w-[100px] text-end">
                    {copy.colActions}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="text-center h-24 text-muted-foreground"
                    >
                      {copy.noCategories}
                    </TableCell>
                  </TableRow>
                ) : (
                  categories.map((cat) => (
                    <TableRow key={cat.id}>
                      <TableCell className="font-medium" dir="ltr">
                        {cat.nameEn}
                      </TableCell>
                      <TableCell dir="rtl">{cat.nameAr}</TableCell>
                      <TableCell>
                        <span className="inline-flex items-center justify-center bg-primary/10 text-primary rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums">
                          {cat._count.cars}
                        </span>
                      </TableCell>
                      <TableCell className="text-end">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(cat.id)}
                          disabled={deletingId === cat.id}
                          aria-label={copy.delete}
                          title={copy.delete}
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        >
                          {deletingId === cat.id ? (
                            <Loader2
                              className="size-4 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <Trash2 className="size-4" aria-hidden="true" />
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </div>
  );
}
