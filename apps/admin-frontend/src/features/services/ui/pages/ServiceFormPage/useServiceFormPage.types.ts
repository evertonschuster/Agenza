import type { SubmitEvent } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { UnsavedChangesGuard } from '@/shared/hooks/useUnsavedChangesGuard';
import type { ServiceFormFieldValues, ServiceFormValues } from './serviceForm';

export interface UseServiceFormPageResult {
  methods: UseFormReturn<ServiceFormFieldValues, unknown, ServiceFormValues>;
  isSaving: boolean;
  canSubmit: boolean;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
  onCancel: () => void;
  leaveGuard: UnsavedChangesGuard;
}
