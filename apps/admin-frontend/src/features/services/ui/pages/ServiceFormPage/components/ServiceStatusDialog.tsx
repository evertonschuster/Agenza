import { PowerIcon, PowerOffIcon } from 'lucide-react';
import { ConfirmDialog } from '@/widgets/confirm-dialog';
import type { ServiceStatusDialogProps } from './ServiceStatusDialog.types';

function ServiceStatusDialog({ statusChange }: ServiceStatusDialogProps) {
  const { name, status, onOpenChange, onConfirm, onChanged } = statusChange;

  if (status === 'active') {
    return (
      <ConfirmDialog
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
        onSuccess={onChanged}
        confirmation={{
          title: 'Desativar serviço?',
          description: `${name} deixa de aparecer entre os serviços ativos. O cadastro continua salvo e pode ser reativado quando precisar.`,
          icon: PowerOffIcon,
          confirmLabel: 'Desativar',
        }}
        error={{ blockedTitle: 'Não é possível desativar' }}
        success={{
          title: 'Serviço desativado',
          description: `O serviço ${name} foi desativado.`,
        }}
      />
    );
  }

  return (
    <ConfirmDialog
      onOpenChange={onOpenChange}
      onConfirm={onConfirm}
      onSuccess={onChanged}
      confirmation={{
        title: 'Reativar serviço?',
        description: `${name} volta a aparecer entre os serviços ativos.`,
        icon: PowerIcon,
        confirmLabel: 'Reativar',
        confirmVariant: 'default',
      }}
      error={{ blockedTitle: 'Não é possível reativar' }}
      success={{
        title: 'Serviço reativado',
        description: `O serviço ${name} foi reativado.`,
      }}
    />
  );
}

export { ServiceStatusDialog };
