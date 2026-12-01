import type { ActiveStatusDialogCopyByStatus } from '@/widgets/active-status-change';

export const SERVICE_STATUS_DIALOG_COPY: ActiveStatusDialogCopyByStatus = {
  active: (name) => ({
    title: 'Desativar serviço?',
    description: `${name} deixa de aparecer entre os serviços ativos. O cadastro continua salvo e pode ser reativado quando precisar.`,
    success: {
      title: 'Serviço desativado',
      description: `O serviço ${name} foi desativado.`,
    },
  }),
  inactive: (name) => ({
    title: 'Reativar serviço?',
    description: `${name} volta a aparecer entre os serviços ativos.`,
    success: {
      title: 'Serviço reativado',
      description: `O serviço ${name} foi reativado.`,
    },
  }),
};
