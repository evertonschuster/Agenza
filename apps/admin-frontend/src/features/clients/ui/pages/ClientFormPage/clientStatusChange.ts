import { UserCheckIcon, UserXIcon } from 'lucide-react';
import type {
  ActiveStatusActions,
  ActiveStatusDialogCopyByStatus,
} from '@/widgets/active-status-change';

export const CLIENT_STATUS_ACTIONS: ActiveStatusActions = {
  active: { label: 'Desativar pessoa', icon: UserXIcon },
  inactive: { label: 'Reativar pessoa', icon: UserCheckIcon },
};

export const CLIENT_STATUS_DIALOG_COPY: ActiveStatusDialogCopyByStatus = {
  active: (name) => ({
    confirmation: {
      title: 'Desativar pessoa?',
      description: `${name} deixa de aparecer entre as pessoas ativas. O cadastro continua salvo e pode ser reativado quando precisar.`,
      icon: UserXIcon,
      confirmLabel: 'Desativar',
    },
    blockedTitle: 'Não é possível desativar',
    success: {
      title: 'Pessoa desativada',
      description: `O cadastro de ${name} foi desativado.`,
    },
  }),
  inactive: (name) => ({
    confirmation: {
      title: 'Reativar pessoa?',
      description: `${name} volta a aparecer entre as pessoas ativas.`,
      icon: UserCheckIcon,
      confirmLabel: 'Reativar',
      confirmVariant: 'default',
    },
    blockedTitle: 'Não é possível reativar',
    success: {
      title: 'Pessoa reativada',
      description: `O cadastro de ${name} foi reativado.`,
    },
  }),
};
