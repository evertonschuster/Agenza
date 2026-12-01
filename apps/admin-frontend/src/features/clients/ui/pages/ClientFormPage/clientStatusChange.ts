import { UserCheckIcon, UserXIcon } from 'lucide-react';
import type { ActiveStatusDialogCopyByStatus } from '@/widgets/active-status-change';

export const CLIENT_STATUS_DIALOG_COPY: ActiveStatusDialogCopyByStatus = {
  active: (name) => ({
    title: 'Desativar pessoa?',
    description: `${name} deixa de aparecer entre as pessoas ativas. O cadastro continua salvo e pode ser reativado quando precisar.`,
    icon: UserXIcon,
    success: {
      title: 'Pessoa desativada',
      description: `O cadastro de ${name} foi desativado.`,
    },
  }),
  inactive: (name) => ({
    title: 'Reativar pessoa?',
    description: `${name} volta a aparecer entre as pessoas ativas.`,
    icon: UserCheckIcon,
    success: {
      title: 'Pessoa reativada',
      description: `O cadastro de ${name} foi reativado.`,
    },
  }),
};
