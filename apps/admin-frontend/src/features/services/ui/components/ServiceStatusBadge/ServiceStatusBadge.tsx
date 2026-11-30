import { Badge } from '@/shared/ui/badge';
import { SERVICE_STATUS_LABELS, type ServiceStatus } from '../../../model/serviceStatus';
import type { ServiceStatusBadgeProps } from './ServiceStatusBadge.types';

const STATUS_BADGE_VARIANT: Record<ServiceStatus, 'success' | 'muted'> = {
  active: 'success',
  inactive: 'muted',
};

function ServiceStatusBadge({ status, className }: Readonly<ServiceStatusBadgeProps>) {
  return (
    <Badge variant={STATUS_BADGE_VARIANT[status]} className={className}>
      {SERVICE_STATUS_LABELS[status]}
    </Badge>
  );
}

export { ServiceStatusBadge };
