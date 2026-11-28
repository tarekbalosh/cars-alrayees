import Link from 'next/link';
import { prisma } from '@/infrastructure/database/prisma';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Car, Tags, Calendar, CalendarCheck, ArrowLeft, ArrowRight } from 'lucide-react';
import { getDictionary, type Locale } from '@/i18n';
import type { BookingStatus } from '@prisma/client';

function getBookingStatusStyle(status: BookingStatus) {
  switch (status) {
    case 'CONFIRMED':
    case 'PAID':
    case 'ACTIVE':
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400';
    case 'PENDING_PAYMENT':
    case 'PAYMENT_PROCESSING':
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-400';
    case 'CANCELLED':
    case 'EXPIRED':
      return 'bg-red-500/15 text-red-700 dark:text-red-400';
    case 'COMPLETED':
      return 'bg-blue-500/15 text-blue-700 dark:text-blue-400';
    default:
      return 'bg-primary/10 text-primary';
  }
}

export default async function AdminDashboardPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale: Locale = lang === 'ar' ? 'ar' : 'en';
  const dict = await getDictionary(locale);
  const copy = dict.admin.dashboard;
  const ArrowIcon = locale === 'ar' ? ArrowLeft : ArrowRight;
  const dateLocale = locale === 'ar' ? 'ar-SA' : 'en-US';

  const [carsCount, categoriesCount, bookingsCount, recentBookings] =
    await Promise.all([
      prisma.car.count(),
      prisma.category.count(),
      prisma.booking.count(),
      prisma.booking.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          status: true,
          pickupDate: true,
          car: { select: { brand: true, model: true } },
          customer: { select: { fullName: true } },
        },
      }),
    ]);

  const stats = [
    {
      title: copy.totalCars,
      value: carsCount,
      href: `/${locale}/admin/cars`,
      icon: Car,
      color: 'text-blue-600',
      bg: 'bg-blue-600/10',
    },
    {
      title: copy.categories,
      value: categoriesCount,
      href: `/${locale}/admin/categories`,
      icon: Tags,
      color: 'text-purple-600',
      bg: 'bg-purple-600/10',
    },
    {
      title: copy.totalBookings,
      value: bookingsCount,
      href: `/${locale}/admin/bookings`,
      icon: Calendar,
      color: 'text-emerald-600',
      bg: 'bg-emerald-600/10',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">
          {copy.title}
        </h1>
        <p className="text-muted-foreground mt-2 text-sm sm:text-base">
          {copy.subtitle}
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {stats.map((stat) => (
          <Link key={stat.href} href={stat.href} className="group block">
            <Card className="border-border/60 shadow-sm hover:shadow-md hover:border-primary/30 transition-all duration-200 h-full">
              <CardHeader className="flex flex-row items-center justify-between gap-4 pb-2">
                <CardTitle className="text-sm font-bold text-muted-foreground tracking-wide">
                  {stat.title}
                </CardTitle>
                <div
                  className={`size-12 shrink-0 rounded-2xl flex items-center justify-center ${stat.bg} ${stat.color} transition-transform group-hover:scale-105`}
                >
                  <stat.icon className="size-6" aria-hidden="true" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-black text-foreground tabular-nums">
                  {stat.value}
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-3 text-foreground">
            <CalendarCheck
              className="size-6 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>{copy.recentBookings}</span>
          </h2>
          <Button variant="outline" size="sm" asChild className="gap-1.5">
            <Link href={`/${locale}/admin/bookings`}>
              <span>{copy.viewAllBookings}</span>
              <ArrowIcon className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <Card className="border-border/60 shadow-sm overflow-hidden">
          {recentBookings.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground flex flex-col items-center">
              <Calendar
                className="size-12 mb-4 text-muted-foreground/30"
                aria-hidden="true"
              />
              <p className="text-base font-medium">{copy.noBookings}</p>
            </div>
          ) : (
            <div className="divide-y divide-border/60">
              {recentBookings.map((booking) => {
                const statusLabel =
                  dict.admin.bookingStatuses[booking.status] ?? booking.status;

                return (
                  <div
                    key={booking.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-muted/30 transition-colors"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="size-11 shrink-0 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-base">
                        {booking.customer.fullName.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground text-base truncate">
                          {booking.customer.fullName}
                        </p>
                        <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-0.5">
                          <Car className="size-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {booking.car.brand} {booking.car.model}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 text-end shrink-0">
                      <div
                        className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${getBookingStatusStyle(booking.status)}`}
                      >
                        {statusLabel}
                      </div>
                      <p className="text-xs sm:text-sm text-muted-foreground font-medium">
                        {copy.pickupOn}:{' '}
                        {new Date(booking.pickupDate).toLocaleDateString(
                          dateLocale,
                          {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          }
                        )}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
