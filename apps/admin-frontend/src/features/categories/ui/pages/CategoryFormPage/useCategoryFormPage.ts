import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { useParams } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { applyApiProblem } from '@/shared/form/applyApiProblem';
import { useCloseRoute } from '@/shared/hooks/useCloseRoute';
import { useIsMounted } from '@/shared/hooks/useIsMounted';
import { toast } from '@/shared/ui/toast';
import { categoriesRepository } from '../../../api/categoriesRepository';
import { createCategory, updateCategory } from '../../../application/categoryUseCases';
import { CATEGORIES_PATH } from '../../categoriesPaths';
import {
  categoryFormSchema,
  toCategoryFormFieldValues,
  type CategoryFormFieldValues,
  type CategoryFormValues,
} from '../../components/CategoryForm/categoryForm';
import type { UseCategoryFormPageResult } from './useCategoryFormPage.types';

export function useCategoryFormPage(): UseCategoryFormPageResult {
  const { id } = useParams();
  const close = useCloseRoute(CATEGORIES_PATH);
  const [loadedId, setLoadedId] = useState<string>();
  const isMountedRef = useIsMounted();
  const submitting = useRef(false);
  const isEdit = id !== undefined;
  const isLoading = isEdit && loadedId !== id;

  const methods = useForm<CategoryFormFieldValues, unknown, CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: toCategoryFormFieldValues(),
  });
  const isSaving = methods.formState.isSubmitting;
  const canSubmit = !isLoading && !isSaving;

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();

    void categoriesRepository.get(id, controller.signal).then((result) => {
      if (controller.signal.aborted) return;

      if (result.ok) {
        methods.reset(toCategoryFormFieldValues(result.data));
        setLoadedId(id);
        return;
      }

      toast.serverError('Não foi possível abrir a categoria', result.error);
      close();
    });

    return () => controller.abort();
  }, [id, methods, close]);

  async function onValid(values: CategoryFormValues) {
    const result = isEdit ? await updateCategory(id, values) : await createCategory(values);

    if (!isMountedRef.current) return;

    if (result.ok) {
      toast.add({
        title: isEdit ? 'Categoria atualizada' : 'Categoria cadastrada',
        description: isEdit
          ? `"${result.data.name}" foi atualizada.`
          : `"${result.data.name}" foi adicionada ao catálogo.`,
        type: 'success',
      });
      close();
      return;
    }

    applyApiProblem({ problem: result.error, methods });
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit || submitting.current) return;
    submitting.current = true;
    void methods
      .handleSubmit(onValid)(event)
      .finally(() => {
        submitting.current = false;
      });
  }

  return {
    isEdit,
    isLoading,
    isSaving,
    canSubmit,
    methods,
    onOpenChange: (open) => {
      if (!open && !isSaving && !submitting.current) close();
    },
    onSubmit: submit,
  };
}
