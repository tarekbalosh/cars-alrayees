import { getBookings } from './actions';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { getDictionary, type Locale } from '@/i18n';
import { BookingRowActions } from './BookingRowActions';
import type { BookingStatus } from '@prisma/client';
import { AdminPagination } from '@/components/admin/AdminPagination';

export const dynamic = 'force-dynamic';

function getStatusBadgeVariant(
  status: BookingStatus
): 'default' | 'secondary' | 'destructive' | 'warning' | 'success' {
  switch (status) {
    case 'CONFIRMED':
    case 'PAID':
    case 'ACTIVE':
    case 'COMPLETED':
      return 'success';
    case 'PENDING_PAYMENT':
    case 'PAYMENT_PROCESSING':
      return 'warning';
    case 'CANCELLED':
    case 'EXPIRED':
      return 'destructive';
    default:
      return 'secondary';
  }
}

export default async function BookingsPage({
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
  const [bookingsResult, dict] = await Promise.all([
    getBookings({ page: requestedPage, pageSize: 20 }),
    getDictionary(locale),
  ]);
  const { items: bookings, total, page, pageSize } = bookingsResult;
  const copy = dict.admin.bookings;
  const dateLocale = locale === 'ar' ? 'ar-SA' : 'en-US';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          {copy.title}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">{copy.subtitle}</p>
      </div>

      <div className="bg-card border border-border/70 rounded-xl shadow-xs overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{copy.colReference}</TableHead>
              <TableHead>{copy.colCustomer}</TableHead>
              <TableHead>{copy.colCar}</TableHead>
              <TableHead>{copy.colDates}</TableHead>
              <TableHead>{copy.colTotal}</TableHead>
              <TableHead>{copy.colStatus}</TableHead>
              <TableHead className="text-end">{copy.colActions}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {bookings.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="text-center h-24 text-muted-foreground"
                >
                  {copy.noBookings}
                </TableCell>
              </TableRow>
            ) : (
              bookings.map((booking) => {
                const statusLabel =
                  dict.admin.bookingStatuses[booking.status] ?? booking.status;

                return (
                  <TableRow key={booking.id}>
                    <TableCell className="font-mono text-xs font-semibold" dir="ltr">
                      {booking.bookingNumber}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">
                        {booking.customer.fullName}
                      </div>
                      <div className="text-xs text-muted-foreground" dir="ltr">
                        {booking.customer.phone}
                      </div>
                      <div className="text-xs text-muted-foreground" dir="ltr">
                        {booking.customer.email}
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">
                      {booking.car.brand} {booking.car.model}
                    </TableCell>
                    <TableCell>
                      <div className="text-xs sm:text-sm">
                        <span className="text-muted-foreground">
                          {copy.start}:{' '}
                        </span>
                        {new Date(booking.pickupDate).toLocaleDateString(
                          dateLocale,
                          { month: 'short', day: 'numeric', year: 'numeric' }
                        )}
                      </div>
                      <div className="text-xs sm:text-sm">
                        <span className="text-muted-foreground">
                          {copy.end}:{' '}
                        </span>
                        {new Date(booking.returnDate).toLocaleDateString(
                          dateLocale,
                          { month: 'short', day: 'numeric', year: 'numeric' }
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="font-semibold tabular-nums">
                      {Number(booking.totalAmount).toLocaleString(dateLocale)}{' '}
                      {booking.currency}
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusBadgeVariant(booking.status)}>
                        {statusLabel}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-end">
                      <BookingRowActions
                        bookingId={booking.id}
                        currentStatus={booking.status}
                        labels={{
                          confirm: copy.confirm,
                          cancel: copy.cancel,
                          complete: copy.complete,
                          delete: copy.delete,
                          confirmDelete: copy.confirmDelete,
                        }}
                      />
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
        <AdminPagination
          basePath={`/${locale}/admin/bookings`}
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
