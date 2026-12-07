import type { SubmitEvent } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useSearchParamsState } from '@/shared/hooks/useSearchParamsState';
import { useTopic } from '@/shared/pubsub/useTopic';
import { usePaginatedList } from '@/widgets/paginated-list-section';
import { clientsRepository } from '../../../api/clientsRepository';
import { clientCreated, clientDeleted, clientUpdated } from '../../../model/clientEvents';
import {
  INITIAL_CLIENT_LIST_FILTERS,
  INITIAL_CLIENT_LIST_QUERY,
  hasClientListFilters,
} from '../../../model/clientListQuery';
import type { ClientListFormValues, UseClientListPageResult } from './useClientListPage.types';

function toFilterQuery(values: ClientListFormValues) {
  const { tag, ...filters } = values;
  return { ...filters, tagId: tag?.id ?? '' };
}

export function useClientListPage(): UseClientListPageResult {
  const [query, setQuery] = useSearchParamsState(INITIAL_CLIENT_LIST_QUERY);
  const { filters, applyFilters, refetch, list, pagination } = usePaginatedList({
    state: [query, setQuery],
    fetchPage: clientsRepository.list,
  });
  const filterForm = useForm<ClientListFormValues>({
    defaultValues: {
      search: filters.search,
      status: filters.status,
      birthdayMonth: filters.birthdayMonth,
      tag: null,
    },
  });
  const draft = useWatch({ control: filterForm.control });

  useTopic(clientCreated, refetch);
  useTopic(clientUpdated, refetch);
  useTopic(clientDeleted, refetch);

  function onFiltersSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    applyFilters(toFilterQuery(filterForm.getValues()));
  }

  function onClearFilters() {
    filterForm.reset({
      search: INITIAL_CLIENT_LIST_FILTERS.search,
      status: INITIAL_CLIENT_LIST_FILTERS.status,
      birthdayMonth: INITIAL_CLIENT_LIST_FILTERS.birthdayMonth,
      tag: null,
    });
    applyFilters(INITIAL_CLIENT_LIST_FILTERS);
  }

  return {
    list,
    pagination,
    searchTerm: filters.search,
    filterForm,
    hasPendingFilters:
      draft.search !== filters.search ||
      draft.status !== filters.status ||
      (draft.tag?.id ?? '') !== filters.tagId ||
      draft.birthdayMonth !== filters.birthdayMonth,
    hasAppliedFilters: hasClientListFilters(filters),
    canClearFilters:
      hasClientListFilters(filters) || hasClientListFilters(toFilterQuery(filterForm.getValues())),
    onFiltersSubmit,
    onClearFilters,
  };
}
