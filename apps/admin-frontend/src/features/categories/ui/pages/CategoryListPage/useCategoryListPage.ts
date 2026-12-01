import { useEffect, useEffectEvent, useRef, useState, type SubmitEvent } from 'react';
import { useForm } from 'react-hook-form';
import type { ApiResult } from '@/shared/api/servicesFacade';
import { useSearchParamsState } from '@/shared/hooks/useSearchParamsState';
import { useTopic } from '@/shared/pubsub/useTopic';
import { ListSectionStatus } from '@/widgets/list-section';
import { categoriesRepository } from '../../../api/categoriesRepository';
import type { Category } from '../../../model/category';
import { categoryCreated, categoryDeleted, categoryUpdated } from '../../../model/categoryEvents';
import {
  INITIAL_CATEGORY_LIST_FILTERS,
  type CategoryListFilters,
} from '../../../model/categoryListFilters';
import type { UseCategoryListPageResult } from './useCategoryListPage.types';

export function useCategoryListPage(): UseCategoryListPageResult {
  const [filters, setFilters] = useSearchParamsState(INITIAL_CATEGORY_LIST_FILTERS);
  const filterForm = useForm<CategoryListFilters>({ defaultValues: filters });
  const [result, setResult] = useState<ApiResult<Category[]> | null>(null);
  const inFlight = useRef<AbortController | null>(null);
  const requested = useRef(filters);

  function send(query: CategoryListFilters) {
    inFlight.current?.abort();
    const controller = new AbortController();
    inFlight.current = controller;

    void categoriesRepository.list(query, controller.signal).then((answer) => {
      if (!controller.signal.aborted) setResult(answer);
    });
  }

  const sendInitial = useEffectEvent(() => send(filters));

  useEffect(() => {
    sendInitial();
    return () => inFlight.current?.abort();
  }, []);

  function request(query: CategoryListFilters) {
    requested.current = query;
    setFilters(query);
    setResult(null);
    send(query);
  }

  function onFiltersSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = { search: filterForm.getValues().search.trim() };
    filterForm.reset(query);
    request(query);
  }

  function onClearFilters() {
    filterForm.reset(INITIAL_CATEGORY_LIST_FILTERS);
    request(INITIAL_CATEGORY_LIST_FILTERS);
  }

  function onRetry() {
    request(filters);
  }

  function refetch() {
    send(requested.current);
  }

  useTopic(categoryCreated, refetch);
  useTopic(categoryUpdated, refetch);
  useTopic(categoryDeleted, refetch);

  const list =
    result === null
      ? { status: ListSectionStatus.Loading, items: [], failure: null }
      : result.ok
        ? { status: ListSectionStatus.Ready, items: result.data, failure: null }
        : {
            status: ListSectionStatus.Error,
            items: [],
            failure: { problem: result.error, onRetry },
          };

  return {
    list,
    searchTerm: filters.search,
    filterForm,
    canClearFilters: filters.search !== INITIAL_CATEGORY_LIST_FILTERS.search,
    onFiltersSubmit,
    onClearFilters,
  };
}
