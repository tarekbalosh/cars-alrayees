'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { deleteCar } from './actions';

interface CarDeleteButtonProps {
  carId: string;
  label: string;
  confirmMessage: string;
  errorHasBookings: string;
  errorDeleteFailed: string;
}

export function CarDeleteButton({
  carId,
  label,
  confirmMessage,
  errorHasBookings,
  errorDeleteFailed,
}: CarDeleteButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleDelete = () => {
    if (!window.confirm(confirmMessage)) return;
    setError(null);

    startTransition(async () => {
      try {
        const result = await deleteCar(carId);
        if (!result.ok) {
          const message =
            result.errorCode === 'CAR_HAS_BOOKINGS'
              ? errorHasBookings
              : errorDeleteFailed;
          setError(message);
          window.alert(message);
          return;
        }
        router.refresh();
      } catch {
        setError(errorDeleteFailed);
        window.alert(errorDeleteFailed);
      }
    });
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={handleDelete}
      disabled={isPending}
      aria-label={label}
      title={error ?? label}
      className="text-destructive hover:text-destructive hover:bg-destructive/10"
    >
      {isPending ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        <Trash2 className="size-4" aria-hidden="true" />
      )}
    </Button>
  );
}
