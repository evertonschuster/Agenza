import { useState } from 'react';
import type {
  ActiveStatusChange,
  UseActiveStatusChangeOptions,
} from './active-status-change.types';

function useActiveStatusChange<T>(
  options: UseActiveStatusChangeOptions<T>,
): ActiveStatusChange<T> | undefined {
  const { id, name, noun, status, deactivate, reactivate, onChanged } = options;
  const [confirmingId, setConfirmingId] = useState<string>();

  const isUnavailable = id === undefined || status === undefined;
  if (confirmingId !== undefined && (isUnavailable || confirmingId !== id)) {
    setConfirmingId(undefined);
  }
  if (id === undefined || status === undefined) return undefined;

  return {
    name,
    noun,
    status,
    isConfirming: confirmingId === id,
    onOpen: () => setConfirmingId(id),
    onOpenChange: (open) => setConfirmingId(open ? id : undefined),
    onConfirm: () => (status === 'active' ? deactivate(id) : reactivate(id)),
    onChanged,
  };
}

export { useActiveStatusChange };
