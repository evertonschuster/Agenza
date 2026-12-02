import type { SubmitEvent } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { applyApiProblem } from '@/shared/form/applyApiProblem';
import { useIsMounted } from '@/shared/hooks/useIsMounted';
import { toast } from '@/shared/ui/toast';
import { createCategory } from '../../../application/categoryUseCases';
import { CATEGORY_NAME_MAX_LENGTH } from '../../../model/category';
import {
  categoryFormSchema,
  toCategoryFormFieldValues,
  type CategoryFormFieldValues,
  type CategoryFormValues,
} from '../../components/CategoryForm/categoryForm';
import type { CategoryCreationDialogProps } from './CategoryCreationDialog.types';
import type { UseCategoryCreationDialogResult } from './useCategoryCreationDialog.types';

export function useCategoryCreationDialog(
  props: CategoryCreationDialogProps,
): UseCategoryCreationDialogResult {
  const { name, onCreated, onCancel } = props;
  const methods = useForm<CategoryFormFieldValues, unknown, CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      ...toCategoryFormFieldValues(),
      name: name.slice(0, CATEGORY_NAME_MAX_LENGTH),
    },
  });
  const isSaving = methods.formState.isSubmitting;
  const isMountedRef = useIsMounted();

  async function onValid(values: CategoryFormValues) {
    const result = await createCategory(values);
    if (!isMountedRef.current) return;
    if (!result.ok) {
      applyApiProblem({ problem: result.error, methods });
      return;
    }

    toast.add({
      title: 'Categoria criada',
      description: `"${result.data.name}" foi criada e selecionada.`,
      type: 'success',
    });
    onCreated(result.data);
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isSaving) void methods.handleSubmit(onValid)(event);
  }

  return {
    methods,
    isSaving,
    onOpenChange: (open) => {
      if (!open && !isSaving) onCancel();
    },
    onSubmit: submit,
  };
}
