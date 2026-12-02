import { PowerIcon, PowerOffIcon } from 'lucide-react';
import { ConfirmDialog } from '@/widgets/confirm-dialog';
import type { ActiveStatusChangeDialogProps } from './active-status-change.types';

const FORMS = {
  masculine: {
    the: 'o',
    thePlural: 'os',
    active: 'ativos',
    deactivated: 'desativado',
    reactivated: 'reativado',
  },
  feminine: {
    the: 'a',
    thePlural: 'as',
    active: 'ativas',
    deactivated: 'desativada',
    reactivated: 'reativada',
  },
} as const;

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function ActiveStatusChangeDialog<T>({ change }: ActiveStatusChangeDialogProps<T>) {
  if (!change?.isConfirming) return null;

  const { status, subject, name } = change;
  const { noun, nounPlural, gender } = subject;
  const form = FORMS[gender];
  const listed = `entre ${form.thePlural} ${nounPlural} ${form.active}`;
  const isDeactivating = status === 'active';
  const done = isDeactivating ? form.deactivated : form.reactivated;

  return (
    <ConfirmDialog
      onOpenChange={change.onOpenChange}
      onConfirm={change.onConfirm}
      onSuccess={change.onChanged}
      confirmation={{
        title: `${isDeactivating ? 'Desativar' : 'Reativar'} ${noun}?`,
        description: isDeactivating
          ? `${name} deixa de aparecer ${listed}. O cadastro continua salvo e pode ser reativado quando precisar.`
          : `${name} volta a aparecer ${listed}.`,
        icon: isDeactivating ? PowerOffIcon : PowerIcon,
        confirmLabel: isDeactivating ? 'Desativar' : 'Reativar',
        confirmVariant: isDeactivating ? 'destructive' : 'default',
      }}
      error={{ blockedTitle: `Não é possível ${isDeactivating ? 'desativar' : 'reativar'}` }}
      success={{
        title: `${capitalize(noun)} ${done}`,
        description: `${capitalize(form.the)} ${noun} ${name} foi ${done}.`,
      }}
    />
  );
}

export { ActiveStatusChangeDialog };
