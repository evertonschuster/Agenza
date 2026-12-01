import { PowerIcon, PowerOffIcon } from 'lucide-react';
import { ConfirmDialog } from '@/widgets/confirm-dialog';
import type { ServiceStatus } from '../../../../model/serviceStatus';
import type { ServiceStatusDialogProps } from './ServiceStatusDialog.types';

const COPY_BY_STATUS = {
  active: (name: string) => ({
    confirmation: {
      title: 'Desativar serviço?',
      description: `${name} deixa de aparecer entre os serviços ativos. O cadastro continua salvo e pode ser reativado quando precisar.`,
      icon: PowerOffIcon,
      confirmLabel: 'Desativar',
    },
    blockedTitle: 'Não é possível desativar',
    success: {
      title: 'Serviço desativado',
      description: `O serviço ${name} foi desativado.`,
    },
  }),
  inactive: (name: string) => ({
    confirmation: {
      title: 'Reativar serviço?',
      description: `${name} volta a aparecer entre os serviços ativos.`,
      icon: PowerIcon,
      confirmLabel: 'Reativar',
      confirmVariant: 'default',
    },
    blockedTitle: 'Não é possível reativar',
    success: {
      title: 'Serviço reativado',
      description: `O serviço ${name} foi reativado.`,
    },
  }),
} as const satisfies Record<ServiceStatus, (name: string) => object>;

function ServiceStatusDialog({ statusChange }: ServiceStatusDialogProps) {
  const { name, status, onOpenChange, onConfirm, onChanged } = statusChange;
  const { confirmation, blockedTitle, success } = COPY_BY_STATUS[status](name);

  return (
    <ConfirmDialog
      onOpenChange={onOpenChange}
      onConfirm={onConfirm}
      onSuccess={onChanged}
      confirmation={confirmation}
      error={{ blockedTitle }}
      success={success}
    />
  );
}

export { ServiceStatusDialog };
