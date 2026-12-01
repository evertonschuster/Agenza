import { ActiveStatusBadge } from '@/shared/ui/active-status-badge';
import { PageHeader } from '@/widgets/page-header';
import { SERVICE_STATUS_LABELS } from '../../../../model/serviceStatus';
import type { ServiceFormHeaderProps } from './ServiceFormHeader.types';

function ServiceFormHeader({ serviceStatus }: ServiceFormHeaderProps) {
  if (!serviceStatus) return <PageHeader />;

  return (
    <PageHeader
      titleAddon={<ActiveStatusBadge status={serviceStatus} labels={SERVICE_STATUS_LABELS} />}
    />
  );
}

export { ServiceFormHeader };
