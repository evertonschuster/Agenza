import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { useCloseRoute } from '@/shared/hooks/useCloseRoute';
import { toast } from '@/shared/ui/toast';
import { categoriesRepository } from '../../../api/categoriesRepository';
import { deleteCategory } from '../../../application/categoryUseCases';
import type { Category } from '../../../model/category';
import { CATEGORIES_PATH } from '../../categoriesPaths';
import type { UseCategoryDeletePageResult } from './useCategoryDeletePage.types';

export function useCategoryDeletePage(): UseCategoryDeletePageResult {
  const { id = '' } = useParams();
  const close = useCloseRoute(CATEGORIES_PATH);
  const [category, setCategory] = useState<Category>();

  useEffect(() => {
    const controller = new AbortController();

    void categoriesRepository.get(id, controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      if (result.ok) {
        setCategory(result.data);
        return;
      }

      toast.serverError('Não foi possível abrir a categoria', result.error);
      close();
    });

    return () => controller.abort();
  }, [id, close]);

  return {
    category,
    onOpenChange: (open) => {
      if (!open) close();
    },
    onConfirm: () => deleteCategory(id),
  };
}
