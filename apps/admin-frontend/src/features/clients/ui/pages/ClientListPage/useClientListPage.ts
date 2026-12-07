import type { SubmitEvent } from 'react';
import { useForm } from 'react-hook-form';
import { useSearchParamsState } from '@/shared/hooks/useSearchParamsState';
import { useTopic } from '@/shared/pubsub/useTopic';
import { usePaginatedList } from '@/widgets/paginated-list-section';
import { clientsRepository } from '../../../api/clientsRepository';
import { clientCreated, clientDeleted, clientUpdated } from '../../../model/clientEvents';
import {
  ALL_BIRTHDAY_MONTHS,
  INITIAL_CLIENT_LIST_FILTERS,
  INITIAL_CLIENT_LIST_QUERY,
  hasClientListFilters,
  type ClientListQuery,
} from '../../../model/clientListQuery';
import type { ClientListFormValues, UseClientListPageResult } from './useClientListPage.types';

type ClientListState = Required<ClientListQuery>;

const URL_DEFAULTS = {
  ...INITIAL_CLIENT_LIST_QUERY,
  tagId: '',
  birthdayMonth: ALL_BIRTHDAY_MONTHS,
};

function fromUrl(url: typeof URL_DEFAULTS): ClientListState {
  return { ...url, tagId: url.tagId || null, birthdayMonth: url.birthdayMonth || null };
}

function toUrl(query: ClientListState): typeof URL_DEFAULTS {
  return {
    ...query,
    tagId: query.tagId ?? '',
    birthdayMonth: query.birthdayMonth ?? ALL_BIRTHDAY_MONTHS,
  };
}

function toFilterQuery(values: ClientListFormValues) {
  const { tag, birthdayMonth, ...filters } = values;
  return { ...filters, tagId: tag?.id ?? null, birthdayMonth: birthdayMonth || null };
}

export function useClientListPage(): UseClientListPageResult {
  const [url, setUrl] = useSearchParamsState(URL_DEFAULTS);
  const state = [fromUrl(url), (next: ClientListState) => setUrl(toUrl(next))] as const;
  const { filters, applyFilters, refetch, list, pagination } = usePaginatedList({
    state,
    fetchPage: clientsRepository.list,
  });
  const filterForm = useForm<ClientListFormValues>({
    defaultValues: {
      search: filters.search,
      status: filters.status,
      birthdayMonth: filters.birthdayMonth ?? ALL_BIRTHDAY_MONTHS,
      tag: null,
    },
  });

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
      birthdayMonth: ALL_BIRTHDAY_MONTHS,
      tag: null,
    });
    applyFilters(INITIAL_CLIENT_LIST_FILTERS);
  }

  return {
    list,
    pagination,
    searchTerm: filters.search,
    filterForm,
    canClearFilters: hasClientListFilters(filters),
    onFiltersSubmit,
    onClearFilters,
  };
}
