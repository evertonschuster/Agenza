import type { SubmitEvent } from 'react';
import { useForm } from 'react-hook-form';
import { useSearchParamsState } from '@/shared/hooks/useSearchParamsState';
import { useTopic } from '@/shared/pubsub/useTopic';
import { usePaginatedList } from '@/widgets/paginated-list-section';
import { categoriesRepository } from '../../../api/categoriesRepository';
import { categoryCreated, categoryDeleted, categoryUpdated } from '../../../model/categoryEvents';
import {
  INITIAL_CATEGORY_LIST_FILTERS,
  INITIAL_CATEGORY_LIST_QUERY,
  type CategoryListFilters,
} from '../../../model/categoryListFilters';
import type { UseCategoryListPageResult } from './useCategoryListPage.types';

export function useCategoryListPage(): UseCategoryListPageResult {
  const state = useSearchParamsState(INITIAL_CATEGORY_LIST_QUERY);
  const { filters, applyFilters, refetch, list, pagination } = usePaginatedList({
    state,
    fetchPage: categoriesRepository.list,
  });
  const filterForm = useForm<CategoryListFilters>({ defaultValues: filters });

  useTopic(categoryCreated, refetch);
  useTopic(categoryUpdated, refetch);
  useTopic(categoryDeleted, refetch);

  function onFiltersSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = { search: filterForm.getValues().search.trim() };
    filterForm.reset(query);
    applyFilters(query);
  }

  function onClearFilters() {
    filterForm.reset(INITIAL_CATEGORY_LIST_FILTERS);
    applyFilters(INITIAL_CATEGORY_LIST_FILTERS);
  }

  return {
    list,
    pagination,
    searchTerm: filters.search,
    filterForm,
    canClearFilters: filters.search !== INITIAL_CATEGORY_LIST_FILTERS.search,
    onFiltersSubmit,
    onClearFilters,
  };
}
