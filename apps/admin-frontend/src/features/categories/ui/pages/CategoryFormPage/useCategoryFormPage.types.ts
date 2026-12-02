import type { SubmitEvent } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type {
  CategoryFormFieldValues,
  CategoryFormValues,
} from '../../components/CategoryForm/categoryForm';

export interface UseCategoryFormPageResult {
  isEdit: boolean;
  isLoading: boolean;
  isSaving: boolean;
  canSubmit: boolean;
  methods: UseFormReturn<CategoryFormFieldValues, unknown, CategoryFormValues>;
  onOpenChange: (open: boolean) => void;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
}
