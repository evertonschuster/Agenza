import type { ServiceStatusChange } from '../useServiceFormPage.types';

export interface ServiceFormHeaderProps {
  readonly isSaving: boolean;
  readonly serviceCode: number | undefined;
  readonly statusChange: ServiceStatusChange | undefined;
}
