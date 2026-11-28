import { getPayments } from './actions';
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
import type { PaymentStatus } from '@prisma/client';
import { AdminPagination } from '@/components/admin/AdminPagination';

export const dynamic = 'force-dynamic';

function getPaymentBadgeVariant(
  status: PaymentStatus
): 'success' | 'destructive' | 'warning' | 'secondary' {
  switch (status) {
    case 'PAID':
      return 'success';
    case 'FAILED':
    case 'CANCELLED':
      return 'destructive';
    case 'PENDING':
    case 'PROCESSING':
      return 'warning';
    default:
      return 'secondary';
  }
}

export default async function PaymentsPage({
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
  const [paymentsResult, dict] = await Promise.all([
    getPayments({ page: requestedPage, pageSize: 20 }),
    getDictionary(locale),
  ]);
  const { items: payments, total, page, pageSize } = paymentsResult;
  const copy = dict.admin.payments;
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
              <TableHead>{copy.colTransactionId}</TableHead>
              <TableHead>{copy.colCustomer}</TableHead>
              <TableHead>{copy.colCar}</TableHead>
              <TableHead>{copy.colAmount}</TableHead>
              <TableHead>{copy.colStatus}</TableHead>
              <TableHead>{copy.colDate}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payments.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center h-24 text-muted-foreground"
                >
                  {copy.noPayments}
                </TableCell>
              </TableRow>
            ) : (
              payments.map((payment) => {
                const statusLabel =
                  dict.admin.paymentStatuses[payment.status] ?? payment.status;

                return (
                  <TableRow key={payment.id}>
                    <TableCell className="font-mono text-xs" dir="ltr">
                      {payment.providerTransactionId || copy.notAvailable}
                    </TableCell>
                    <TableCell>
                      {payment.booking?.customer?.fullName || copy.unknown}
                    </TableCell>
                    <TableCell>
                      {payment.booking?.car
                        ? `${payment.booking.car.brand} ${payment.booking.car.model}`
                        : copy.notAvailable}
                    </TableCell>
                    <TableCell className="font-semibold tabular-nums">
                      {Number(payment.amount).toLocaleString(dateLocale)}{' '}
                      {payment.currency}
                    </TableCell>
                    <TableCell>
                      <Badge variant={getPaymentBadgeVariant(payment.status)}>
                        {statusLabel}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {payment.createdAt.toLocaleString(dateLocale, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
        <AdminPagination
          basePath={`/${locale}/admin/payments`}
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
