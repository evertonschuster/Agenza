import type { SubmitEvent } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type {
  CategoryFormFieldValues,
  CategoryFormValues,
} from '../../components/CategoryForm/categoryForm';

export interface UseCategoryCreationDialogResult {
  methods: UseFormReturn<CategoryFormFieldValues, unknown, CategoryFormValues>;
  isSaving: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
}
