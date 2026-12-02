import type { SubmitEvent } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { CategoryFormFieldValues, CategoryFormValues } from './categoryForm';

export interface CategoryFormDialogProps {
  readonly methods: UseFormReturn<CategoryFormFieldValues, unknown, CategoryFormValues>;
  readonly isEdit: boolean;
  readonly isLoading: boolean;
  readonly isSaving: boolean;
  readonly canSubmit: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
  readonly finalFocus?: (() => HTMLElement | null) | undefined;
}
