import type { SubmitEvent } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { ServiceFormFieldValues, ServiceFormValues } from './serviceForm';

export interface UseServiceFormPageResult {
  methods: UseFormReturn<ServiceFormFieldValues, unknown, ServiceFormValues>;
  isSaving: boolean;
  canSubmit: boolean;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}
