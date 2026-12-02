import { useState } from 'react';
import { PowerIcon, PowerOffIcon } from 'lucide-react';
import { ConfirmDialog } from '@/widgets/confirm-dialog';
import type {
  ActiveStatusChange,
  ActiveStatusChangeDialogProps,
} from './active-status-change.types';

function ActiveStatusChangeDialog<T>({ change }: ActiveStatusChangeDialogProps<T>) {
  if (!change?.isConfirming) return null;

  return <ConfirmingDialog change={change} />;
}

function ConfirmingDialog<T>({ change }: Readonly<{ change: ActiveStatusChange<T> }>) {
  // The status flips as soon as the request succeeds, while the dialog is still closing.
  const [status] = useState(change.status);
  const { noun, name } = change;
  const isDeactivating = status === 'active';
  const done = isDeactivating ? 'desativado' : 'reativado';

  return (
    <ConfirmDialog
      onOpenChange={change.onOpenChange}
      onConfirm={change.onConfirm}
      onSuccess={change.onChanged}
      confirmation={{
        title: `${isDeactivating ? 'Desativar' : 'Reativar'} ${noun}?`,
        description: isDeactivating
          ? `O cadastro de ${name} deixa de aparecer entre os ativos. Ele continua salvo e pode ser reativado quando precisar.`
          : `O cadastro de ${name} volta a aparecer entre os ativos.`,
        icon: isDeactivating ? PowerOffIcon : PowerIcon,
        confirmLabel: isDeactivating ? 'Desativar' : 'Reativar',
        confirmVariant: isDeactivating ? 'destructive' : 'default',
      }}
      error={{ blockedTitle: `Não é possível ${isDeactivating ? 'desativar' : 'reativar'}` }}
      success={{ title: `Cadastro ${done}`, description: `O cadastro de ${name} foi ${done}.` }}
    />
  );
}

export { ActiveStatusChangeDialog };
