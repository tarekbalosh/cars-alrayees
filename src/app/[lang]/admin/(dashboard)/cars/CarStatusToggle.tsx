'use client';

import { useState } from 'react';
import { Switch } from '@/components/ui/switch';
import { toggleCarStatus } from './actions';

interface CarStatusToggleProps {
  carId: string;
  initialStatus: boolean;
  availableLabel: string;
  unavailableLabel: string;
}

export function CarStatusToggle({
  carId,
  initialStatus,
  availableLabel,
  unavailableLabel,
}: CarStatusToggleProps) {
  const [isAvailable, setIsAvailable] = useState(initialStatus);
  const [isPending, setIsPending] = useState(false);

  const handleToggle = async (checked: boolean) => {
    setIsAvailable(checked);
    setIsPending(true);
    try {
      await toggleCarStatus(carId, checked);
    } catch (error) {
      console.error(error);
      setIsAvailable(!checked);
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="flex items-center gap-2.5">
      <Switch
        checked={isAvailable}
        onCheckedChange={handleToggle}
        disabled={isPending}
        className={isAvailable ? '!bg-emerald-500' : ''}
      />
      <span className="text-sm font-medium min-w-[4.5rem]">
        {isAvailable ? availableLabel : unavailableLabel}
      </span>
    </div>
  );
}
