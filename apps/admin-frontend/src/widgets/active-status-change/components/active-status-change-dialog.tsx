import { ConfirmDialog } from '@/widgets/confirm-dialog';
import { defaultDialogCopy } from '../active-status-change-copy';
import type { ActiveStatusChangeDialogProps } from '../active-status-change.types';

function ActiveStatusChangeDialog<T>({ change, overrides }: ActiveStatusChangeDialogProps<T>) {
  if (!change?.isConfirming) return null;

  const { status, subject, name } = change;
  const copy = { ...defaultDialogCopy(subject, status, name), ...overrides?.[status]?.(name) };

  return (
    <ConfirmDialog
      onOpenChange={change.onOpenChange}
      onConfirm={change.onConfirm}
      onSuccess={change.onChanged}
      confirmation={{
        title: copy.title,
        description: copy.description,
        icon: copy.icon,
        confirmLabel: copy.confirmLabel,
        confirmVariant: status === 'active' ? 'destructive' : 'default',
      }}
      error={{ blockedTitle: copy.blockedTitle }}
      success={{ title: copy.successTitle, description: copy.successDescription }}
    />
  );
}

export { ActiveStatusChangeDialog };
