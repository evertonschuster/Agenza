import type { SubmitEvent } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { ApiResult } from '@/shared/api/servicesFacade';
import type { UnsavedChangesGuard } from '@/shared/hooks/useUnsavedChangesGuard';
import type { Service } from '../../../model/service';
import type { ServiceStatus } from '../../../model/serviceStatus';
import type { ServiceFormFieldValues, ServiceFormValues } from './serviceForm';

export const ServiceFormStatus = {
  Loading: 'loading',
  Ready: 'ready',
} as const;

export type ServiceFormStatus = (typeof ServiceFormStatus)[keyof typeof ServiceFormStatus];

export interface ServiceStatusChange {
  name: string;
  status: ServiceStatus;
  isConfirming: boolean;
  onOpen: () => void;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => Promise<ApiResult<Service>>;
  onChanged: (service: Service) => void;
}

export interface UseServiceFormPageResult {
  status: ServiceFormStatus;
  serviceCode: number | undefined;
  statusChange: ServiceStatusChange | undefined;
  methods: UseFormReturn<ServiceFormFieldValues, unknown, ServiceFormValues>;
  isSaving: boolean;
  canSubmit: boolean;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
  onCancel: () => void;
  leaveGuard: UnsavedChangesGuard;
}
