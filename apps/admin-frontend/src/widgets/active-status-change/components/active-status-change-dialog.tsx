import { PowerIcon, PowerOffIcon } from 'lucide-react';
import type { ActiveStatus } from '@/shared/ui/active-status-badge';
import { ConfirmDialog } from '@/widgets/confirm-dialog';
import type { ActiveStatusChangeDialogProps } from '../active-status-change.types';

const DEFAULTS = {
  active: {
    icon: PowerOffIcon,
    confirmLabel: 'Desativar',
    confirmVariant: 'destructive',
    blockedTitle: 'Não é possível desativar',
  },
  inactive: {
    icon: PowerIcon,
    confirmLabel: 'Reativar',
    confirmVariant: 'default',
    blockedTitle: 'Não é possível reativar',
  },
} as const satisfies Record<ActiveStatus, object>;

function ActiveStatusChangeDialog<T>({ change, copy }: ActiveStatusChangeDialogProps<T>) {
  if (!change?.isConfirming) return null;

  const defaults = DEFAULTS[change.status];
  const { title, description, success, icon, confirmLabel, blockedTitle } = copy[change.status](
    change.name,
  );

  return (
    <ConfirmDialog
      onOpenChange={change.onOpenChange}
      onConfirm={change.onConfirm}
      onSuccess={change.onChanged}
      confirmation={{
        title,
        description,
        icon: icon ?? defaults.icon,
        confirmLabel: confirmLabel ?? defaults.confirmLabel,
        confirmVariant: defaults.confirmVariant,
      }}
      error={{ blockedTitle: blockedTitle ?? defaults.blockedTitle }}
      success={success}
    />
  );
}

export { ActiveStatusChangeDialog };
