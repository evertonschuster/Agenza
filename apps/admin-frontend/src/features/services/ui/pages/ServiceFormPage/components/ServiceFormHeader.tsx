import { PowerIcon, PowerOffIcon } from 'lucide-react';
import { ActiveStatusBadge } from '@/shared/ui/active-status-badge';
import { ActiveStatusChangeButton, type ActiveStatusActions } from '@/widgets/active-status-change';
import { PageHeader } from '@/widgets/page-header';
import { SERVICE_STATUS_LABELS } from '../../../../model/serviceStatus';
import type { ServiceFormHeaderProps } from './ServiceFormHeader.types';

const SERVICE_STATUS_ACTIONS: ActiveStatusActions = {
  active: { label: 'Desativar serviço', icon: PowerOffIcon },
  inactive: { label: 'Reativar serviço', icon: PowerIcon },
};

function ServiceFormHeader({ isSaving, serviceCode, statusChange }: ServiceFormHeaderProps) {
  if (!statusChange) return <PageHeader />;

  return (
    <PageHeader
      titleAddon={
        <>
          {serviceCode !== undefined && (
            <span className="text-lg font-semibold tabular-nums md:text-xl">
              <span className="sr-only">Código </span>#{serviceCode}
            </span>
          )}
          <ActiveStatusBadge status={statusChange.status} labels={SERVICE_STATUS_LABELS} />
        </>
      }
      actions={
        <ActiveStatusChangeButton
          change={statusChange}
          actions={SERVICE_STATUS_ACTIONS}
          disabled={isSaving}
        />
      }
    />
  );
}

export { ServiceFormHeader };
