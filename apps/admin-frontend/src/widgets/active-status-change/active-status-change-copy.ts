import { PowerIcon, PowerOffIcon } from 'lucide-react';
import type { ActiveStatus } from '@/shared/ui/active-status-badge';
import type { ActiveStatusDialogCopy, ActiveStatusSubject } from './active-status-change.types';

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

function defaultDialogCopy(
  subject: ActiveStatusSubject,
  status: ActiveStatus,
  name: string,
): ActiveStatusDialogCopy {
  const { noun, nounPlural, gender } = subject;
  const form = FORMS[gender];
  const listed = `entre ${form.thePlural} ${nounPlural} ${form.active}`;

  if (status === 'active') {
    return {
      title: `Desativar ${noun}?`,
      description: `${name} deixa de aparecer ${listed}. O cadastro continua salvo e pode ser reativado quando precisar.`,
      icon: PowerOffIcon,
      confirmLabel: 'Desativar',
      blockedTitle: 'Não é possível desativar',
      successTitle: `${capitalize(noun)} ${form.deactivated}`,
      successDescription: `${capitalize(form.the)} ${noun} ${name} foi ${form.deactivated}.`,
    };
  }

  return {
    title: `Reativar ${noun}?`,
    description: `${name} volta a aparecer ${listed}.`,
    icon: PowerIcon,
    confirmLabel: 'Reativar',
    blockedTitle: 'Não é possível reativar',
    successTitle: `${capitalize(noun)} ${form.reactivated}`,
    successDescription: `${capitalize(form.the)} ${noun} ${name} foi ${form.reactivated}.`,
  };
}

function defaultActionLabel(subject: ActiveStatusSubject, status: ActiveStatus): string {
  return `${status === 'active' ? 'Desativar' : 'Reativar'} ${subject.noun}`;
}

export { defaultActionLabel, defaultDialogCopy };
