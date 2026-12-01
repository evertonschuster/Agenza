import { PowerIcon, PowerOffIcon } from 'lucide-react';
import { ActiveStatusBadge } from '@/shared/ui/active-status-badge';
import { Button } from '@/shared/ui/button';
import { PageHeader } from '@/widgets/page-header';
import { SERVICE_STATUS_LABELS } from '../../../../model/serviceStatus';
import type { ServiceFormHeaderProps } from './ServiceFormHeader.types';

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
        <Button type="button" variant="outline" disabled={isSaving} onClick={statusChange.onOpen}>
          {statusChange.status === 'active' ? (
            <>
              <PowerOffIcon aria-hidden="true" />
              Desativar serviço
            </>
          ) : (
            <>
              <PowerIcon aria-hidden="true" />
              Reativar serviço
            </>
          )}
        </Button>
      }
    />
  );
}

export { ServiceFormHeader };
