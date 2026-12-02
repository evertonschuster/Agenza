import type { ActiveStatusChange } from '@/widgets/active-status-change';
import type { Service } from '../../../../model/service';

export interface ServiceFormHeaderProps {
  readonly isSaving: boolean;
  readonly serviceCode: number | undefined;
  readonly statusChange: ActiveStatusChange<Service> | undefined;
}
