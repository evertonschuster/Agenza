import { ActiveStatusBadge } from '@/shared/ui/active-status-badge';
import { PageHeader } from '@/widgets/page-header';
import { SERVICE_STATUS_LABELS } from '../../../../model/serviceStatus';
import type { ServiceFormHeaderProps } from './ServiceFormHeader.types';

function ServiceFormHeader({ serviceStatus, serviceCode }: ServiceFormHeaderProps) {
  if (!serviceStatus) return <PageHeader />;

  return (
    <PageHeader
      titleAddon={
        <>
          {serviceCode !== undefined && (
            <span className="text-lg font-semibold tabular-nums md:text-xl">
              <span className="sr-only">Código </span>#{serviceCode}
            </span>
          )}
          <ActiveStatusBadge status={serviceStatus} labels={SERVICE_STATUS_LABELS} />
        </>
      }
    />
  );
}

export { ServiceFormHeader };
