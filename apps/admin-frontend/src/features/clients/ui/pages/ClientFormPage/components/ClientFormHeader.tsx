import { UserCheckIcon, UserXIcon } from 'lucide-react';
import { ActiveStatusBadge } from '@/shared/ui/active-status-badge';
import { ActiveStatusChangeButton, type ActiveStatusActions } from '@/widgets/active-status-change';
import { PageHeader } from '@/widgets/page-header';
import { CLIENT_STATUS_LABELS } from '../../../../model/clientStatus';
import type { ClientFormHeaderProps } from './ClientFormHeader.types';

const CLIENT_STATUS_ACTIONS: ActiveStatusActions = {
  active: { label: 'Desativar pessoa', icon: UserXIcon },
  inactive: { label: 'Reativar pessoa', icon: UserCheckIcon },
};

function ClientFormHeader({ isSaving, statusChange }: ClientFormHeaderProps) {
  if (!statusChange) return <PageHeader />;

  return (
    <PageHeader
      titleAddon={<ActiveStatusBadge status={statusChange.status} labels={CLIENT_STATUS_LABELS} />}
      actions={
        <ActiveStatusChangeButton
          change={statusChange}
          actions={CLIENT_STATUS_ACTIONS}
          disabled={isSaving}
        />
      }
    />
  );
}

export { ClientFormHeader };
