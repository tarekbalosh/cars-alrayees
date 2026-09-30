import { prisma } from '@/infrastructure/database/prisma';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Car, Tags, Calendar, CalendarCheck } from 'lucide-react';
import { Booking, Car as CarModel } from '@prisma/client';

export default async function AdminDashboardPage() {
  const [carsCount, categoriesCount, bookingsCount, recentBookings] = await Promise.all([
    prisma.car.count(),
    prisma.category.count(),
    prisma.booking.count(),
    prisma.booking.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { car: true, customer: true },
    })
  ]);

  const stats = [
    { title: 'Total Cars', value: carsCount, icon: Car, color: 'text-blue-600', bg: 'bg-blue-600/10' },
    { title: 'Categories', value: categoriesCount, icon: Tags, color: 'text-purple-600', bg: 'bg-purple-600/10' },
    { title: 'Total Bookings', value: bookingsCount, icon: Calendar, color: 'text-emerald-600', bg: 'bg-emerald-600/10' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">Dashboard Overview</h1>
        <p className="text-muted-foreground mt-2 text-base">Welcome back to your administration center.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {stats.map((stat, index) => (
          <Card key={index} className="border-border/50 shadow-sm hover:shadow-md transition-all duration-200">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-bold text-muted-foreground uppercase tracking-wider">{stat.title}</CardTitle>
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${stat.bg} ${stat.color}`}>
                <stat.icon className="h-6 w-6" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-black text-foreground">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-10">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold flex items-center text-foreground">
            <CalendarCheck className="mr-3 h-6 w-6 text-primary" />
            Recent Bookings
          </h2>
        </div>
        <Card className="border-border/50 shadow-sm overflow-hidden">
          {recentBookings.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground flex flex-col items-center">
              <Calendar className="w-12 h-12 mb-4 text-muted-foreground/30" />
              <p className="text-lg font-medium">No bookings found yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {recentBookings.map((booking: Booking & { car: CarModel, customer: any }) => (
                <div key={booking.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-muted/30 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-lg">
                      {booking.customer.fullName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold text-foreground text-base">{booking.customer.fullName}</p>
                      <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-0.5">
                        <Car className="w-3.5 h-3.5" />
                        {booking.car.brand} {booking.car.model}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2 text-right">
                    <div className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${
                      booking.status === 'CONFIRMED' ? 'bg-emerald-500/15 text-emerald-700' :
                      booking.status === 'PENDING_PAYMENT' ? 'bg-amber-500/15 text-amber-700' :
                      booking.status === 'CANCELLED' ? 'bg-red-500/15 text-red-700' :
                      'bg-primary/10 text-primary'
                    }`}>
                      {booking.status.replace('_', ' ')}
                    </div>
                    <p className="text-sm text-muted-foreground font-medium">
                      {new Date(booking.pickupDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
