import { useState } from 'react';
import type {
  ActiveStatusChange,
  UseActiveStatusChangeOptions,
} from './active-status-change.types';

function useActiveStatusChange<T>(
  options: UseActiveStatusChangeOptions<T>,
): ActiveStatusChange<T> | undefined {
  const { id, name, subject, status, deactivate, reactivate, onChanged } = options;
  const [isConfirming, setIsConfirming] = useState(false);

  if (id === undefined || status === undefined) return undefined;

  return {
    name,
    subject,
    status,
    isConfirming,
    onOpen: () => setIsConfirming(true),
    onOpenChange: setIsConfirming,
    onConfirm: () => (status === 'active' ? deactivate(id) : reactivate(id)),
    onChanged,
  };
}

export { useActiveStatusChange };
