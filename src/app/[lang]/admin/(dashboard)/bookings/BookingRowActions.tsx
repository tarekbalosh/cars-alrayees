'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { BookingStatus } from '@prisma/client';
import { updateBookingStatus, deleteBooking } from './actions';

interface BookingRowActionsProps {
  bookingId: string;
  currentStatus: BookingStatus;
  labels: {
    confirm: string;
    cancel: string;
    complete: string;
    delete: string;
    confirmDelete: string;
  };
}

export function BookingRowActions({
  bookingId,
  currentStatus,
  labels,
}: BookingRowActionsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleStatusChange = (status: BookingStatus) => {
    startTransition(async () => {
      await updateBookingStatus(bookingId, status);
      router.refresh();
    });
  };

  const handleDelete = () => {
    if (!window.confirm(labels.confirmDelete)) return;
    startTransition(async () => {
      await deleteBooking(bookingId);
      router.refresh();
    });
  };

  return (
    <div className="flex justify-end gap-1.5 items-center">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={isPending || currentStatus === 'CONFIRMED'}
        onClick={() => handleStatusChange('CONFIRMED')}
      >
        {labels.confirm}
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={isPending || currentStatus === 'COMPLETED'}
        onClick={() => handleStatusChange('COMPLETED')}
      >
        {labels.complete}
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="text-destructive border-destructive/50 hover:bg-destructive/10 hover:text-destructive"
        disabled={isPending || currentStatus === 'CANCELLED'}
        onClick={() => handleStatusChange('CANCELLED')}
      >
        {labels.cancel}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={isPending}
        onClick={handleDelete}
        aria-label={labels.delete}
        title={labels.delete}
        className="text-destructive hover:text-destructive hover:bg-destructive/10"
      >
        {isPending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Trash2 className="size-4" aria-hidden="true" />
        )}
      </Button>
    </div>
  );
}
