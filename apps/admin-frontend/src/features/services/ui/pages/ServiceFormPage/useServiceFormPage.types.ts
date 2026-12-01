import type { SubmitEvent } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { UnsavedChangesGuard } from '@/shared/hooks/useUnsavedChangesGuard';
import type { ServiceStatus } from '../../../model/serviceStatus';
import type { ServiceFormFieldValues, ServiceFormValues } from './serviceForm';

export const ServiceFormStatus = {
  Loading: 'loading',
  Ready: 'ready',
} as const;

export type ServiceFormStatus = (typeof ServiceFormStatus)[keyof typeof ServiceFormStatus];

export interface UseServiceFormPageResult {
  status: ServiceFormStatus;
  serviceStatus: ServiceStatus | undefined;
  serviceCode: number | undefined;
  methods: UseFormReturn<ServiceFormFieldValues, unknown, ServiceFormValues>;
  isSaving: boolean;
  canSubmit: boolean;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
  onCancel: () => void;
  leaveGuard: UnsavedChangesGuard;
}
