import { ConfirmDialog } from '@/widgets/confirm-dialog';
import type { ActiveStatusChangeDialogProps } from '../active-status-change.types';

function ActiveStatusChangeDialog<T>({ change, copy }: ActiveStatusChangeDialogProps<T>) {
  if (!change?.isConfirming) return null;

  const { confirmation, blockedTitle, success } = copy[change.status](change.name);

  return (
    <ConfirmDialog
      onOpenChange={change.onOpenChange}
      onConfirm={change.onConfirm}
      onSuccess={change.onChanged}
      confirmation={confirmation}
      error={{ blockedTitle }}
      success={success}
    />
  );
}

export { ActiveStatusChangeDialog };
