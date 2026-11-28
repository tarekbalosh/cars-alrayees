import { getCustomers } from './actions';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getDictionary, type Locale } from '@/i18n';
import { AdminPagination } from '@/components/admin/AdminPagination';

export const dynamic = 'force-dynamic';

export default async function CustomersPage({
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
  const [customersResult, dict] = await Promise.all([
    getCustomers({ page: requestedPage, pageSize: 20 }),
    getDictionary(locale),
  ]);
  const { items: customers, total, page, pageSize } = customersResult;
  const copy = dict.admin.customers;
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
              <TableHead>{copy.colName}</TableHead>
              <TableHead>{copy.colContact}</TableHead>
              <TableHead>{copy.colBookings}</TableHead>
              <TableHead>{copy.colJoined}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {customers.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="text-center h-24 text-muted-foreground"
                >
                  {copy.noCustomers}
                </TableCell>
              </TableRow>
            ) : (
              customers.map((customer) => (
                <TableRow key={customer.id}>
                  <TableCell className="font-medium">
                    {customer.fullName}
                  </TableCell>
                  <TableCell>
                    <div className="text-sm" dir="ltr">
                      {customer.email}
                    </div>
                    <div className="text-xs text-muted-foreground" dir="ltr">
                      {customer.phone}
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center justify-center bg-primary/10 text-primary rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums">
                      {customer._count.bookings}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {customer.createdAt.toLocaleDateString(dateLocale, {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <AdminPagination
          basePath={`/${locale}/admin/customers`}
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
