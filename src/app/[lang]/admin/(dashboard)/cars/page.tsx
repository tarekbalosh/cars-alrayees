import { getCars } from './actions';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Plus, Pencil, AlertTriangle, Image as ImageIcon } from 'lucide-react';
import Link from 'next/link';
import { CarStatusToggle } from './CarStatusToggle';
import { CarDeleteButton } from './CarDeleteButton';
import {
  hasMissingCarImages,
  MIN_RECOMMENDED_CAR_IMAGES,
} from '@/lib/car-images';
import { getDictionary, type Locale } from '@/i18n';
import { AdminPagination } from '@/components/admin/AdminPagination';

export const dynamic = 'force-dynamic';

export default async function CarsAdminPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { lang } = await params;
  const resolvedSearchParams = await searchParams;
  const requestedPage = Math.max(
    1,
    Number.parseInt(resolvedSearchParams.page ?? '1', 10) || 1
  );
  const locale: Locale = lang === 'ar' ? 'ar' : 'en';
  const [carsResult, dict] = await Promise.all([
    getCars({ page: requestedPage, pageSize: 20 }),
    getDictionary(locale),
  ]);
  const { items: cars, total, page, pageSize } = carsResult;
  const copy = dict.admin.cars;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {copy.title}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{copy.subtitle}</p>
        </div>
        <Button asChild className="gap-2">
          <Link href={`/${locale}/admin/cars/new`}>
            <Plus className="size-4" aria-hidden="true" />
            <span>{copy.addCar}</span>
          </Link>
        </Button>
      </div>

      <div className="bg-card border border-border/70 rounded-xl shadow-xs overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{copy.colCar}</TableHead>
              <TableHead>{copy.colCategory}</TableHead>
              <TableHead>{copy.colYear}</TableHead>
              <TableHead>{copy.colPhotos}</TableHead>
              <TableHead>{copy.colStatus}</TableHead>
              <TableHead className="text-end">{copy.colActions}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {cars.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center h-24 text-muted-foreground"
                >
                  {copy.noCars}
                </TableCell>
              </TableRow>
            ) : (
              cars.map((car) => {
                const missingPhotos = hasMissingCarImages(car.images, car.id);
                const categoryName =
                  locale === 'ar' ? car.category?.nameAr : car.category?.nameEn;

                return (
                  <TableRow key={car.id}>
                    <TableCell className="font-medium">
                      {car.brand} {car.model}
                    </TableCell>
                    <TableCell>{categoryName}</TableCell>
                    <TableCell className="tabular-nums">{car.year}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground tabular-nums">
                          <ImageIcon className="size-3.5" aria-hidden="true" />
                          {car.images.length}/{MIN_RECOMMENDED_CAR_IMAGES}+
                        </span>
                        {missingPhotos && (
                          <Badge variant="warning" className="gap-1">
                            <AlertTriangle
                              className="size-3"
                              aria-hidden="true"
                            />
                            <span>{copy.missingPhotos}</span>
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <CarStatusToggle
                        carId={car.id}
                        initialStatus={car.isAvailable}
                        availableLabel={copy.available}
                        unavailableLabel={copy.unavailable}
                      />
                    </TableCell>
                    <TableCell className="text-end">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          asChild
                          variant="ghost"
                          size="icon"
                          aria-label={copy.edit}
                          title={copy.edit}
                          className="hover:bg-primary/10 hover:text-primary"
                        >
                          <Link href={`/${locale}/admin/cars/${car.id}/edit`}>
                            <Pencil className="size-4" aria-hidden="true" />
                          </Link>
                        </Button>
                        <CarDeleteButton
                          carId={car.id}
                          label={copy.delete}
                          confirmMessage={copy.confirmDelete}
                          errorHasBookings={copy.errorHasBookings}
                          errorDeleteFailed={copy.errorDeleteFailed}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
        <AdminPagination
          basePath={`/${locale}/admin/cars`}
          lang={locale}
          page={page}
          pageSize={pageSize}
          total={total}
          labels={dict.admin.pagination}
        />
      </div>
    </div>
  );
}
