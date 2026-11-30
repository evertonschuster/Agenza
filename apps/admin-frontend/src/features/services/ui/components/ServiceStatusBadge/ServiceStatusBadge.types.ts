import type { ServiceStatus } from '../../../model/serviceStatus';

export interface ServiceStatusBadgeProps {
  status: ServiceStatus;
  className?: string | undefined;
}
