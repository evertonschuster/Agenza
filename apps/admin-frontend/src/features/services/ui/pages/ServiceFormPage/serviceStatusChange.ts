import { PowerIcon, PowerOffIcon } from 'lucide-react';
import type {
  ActiveStatusActions,
  ActiveStatusDialogCopyByStatus,
} from '@/widgets/active-status-change';

export const SERVICE_STATUS_ACTIONS: ActiveStatusActions = {
  active: { label: 'Desativar serviço', icon: PowerOffIcon },
  inactive: { label: 'Reativar serviço', icon: PowerIcon },
};

export const SERVICE_STATUS_DIALOG_COPY: ActiveStatusDialogCopyByStatus = {
  active: (name) => ({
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
  inactive: (name) => ({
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
};
