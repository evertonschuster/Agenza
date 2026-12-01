import type { ServiceStatus } from '../../../../model/serviceStatus';

export interface ServiceFormHeaderProps {
  readonly serviceStatus: ServiceStatus | undefined;
  readonly serviceCode: number | undefined;
}
