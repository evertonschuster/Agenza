import type { SubmitEvent } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useSearchParamsState } from '@/shared/hooks/useSearchParamsState';
import { useTopic } from '@/shared/pubsub/useTopic';
import { usePaginatedList } from '@/widgets/paginated-list-section';
import { servicesRepository } from '../../../api/servicesRepository';
import { serviceCreated } from '../../../model/serviceEvents';
import {
  INITIAL_SERVICE_LIST_FILTERS,
  INITIAL_SERVICE_LIST_QUERY,
  type ServiceListFilters,
} from '../../../model/serviceListFilters';
import type { UseServiceListPageResult } from './useServiceListPage.types';

export function useServiceListPage(): UseServiceListPageResult {
  const state = useSearchParamsState(INITIAL_SERVICE_LIST_QUERY);
  const { filters, applyFilters, refetch, list, pagination } = usePaginatedList({
    state,
    fetchPage: servicesRepository.list,
  });
  const filterForm = useForm<ServiceListFilters>({ defaultValues: filters });
  const typedSearch = useWatch({ control: filterForm.control, name: 'search' });

  useTopic(serviceCreated, refetch);

  function onFiltersSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    applyFilters(filterForm.getValues());
  }

  function onClearFilters() {
    filterForm.reset(INITIAL_SERVICE_LIST_FILTERS);
    applyFilters(INITIAL_SERVICE_LIST_FILTERS);
  }

  return {
    list,
    pagination,
    searchTerm: filters.search,
    filterForm,
    hasPendingFilters: typedSearch !== filters.search,
    canClearFilters: filters.search !== INITIAL_SERVICE_LIST_FILTERS.search,
    onFiltersSubmit,
    onClearFilters,
  };
}
