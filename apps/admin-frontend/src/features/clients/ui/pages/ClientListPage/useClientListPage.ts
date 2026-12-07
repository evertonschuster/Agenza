import { useEffect, useState, type SubmitEvent } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { tagsRepository } from '@/features/tags';
import type { ApiProblem } from '@/shared/api/servicesFacade';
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

function toFilterQuery(values: ClientListFormValues, unresolvedTagId: string) {
  const { tag, ...filters } = values;
  return { ...filters, tagId: tag?.id ?? unresolvedTagId };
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
  const [unresolvedTagId, setUnresolvedTagId] = useState(filters.tagId);
  const [tagProblem, setTagProblem] = useState<ApiProblem | null>(null);
  const { setValue, subscribe } = filterForm;

  useEffect(
    () =>
      subscribe({
        name: 'tag',
        exact: true,
        formState: { values: true },
        callback: () => {
          setUnresolvedTagId('');
          setTagProblem(null);
        },
      }),
    [subscribe],
  );

  useEffect(() => {
    if (!unresolvedTagId || tagProblem) return;
    const controller = new AbortController();
    void tagsRepository.get(unresolvedTagId, controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      if (!result.ok) {
        setTagProblem(result.error);
        return;
      }
      setValue('tag', result.data);
      setUnresolvedTagId('');
    });
    return () => controller.abort();
  }, [unresolvedTagId, tagProblem, setValue]);

  useTopic(clientCreated, refetch);
  useTopic(clientUpdated, refetch);
  useTopic(clientDeleted, refetch);

  function onFiltersSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    applyFilters(toFilterQuery(filterForm.getValues(), unresolvedTagId));
  }

  function onClearFilters() {
    filterForm.reset({
      search: INITIAL_CLIENT_LIST_FILTERS.search,
      status: INITIAL_CLIENT_LIST_FILTERS.status,
      birthdayMonth: INITIAL_CLIENT_LIST_FILTERS.birthdayMonth,
      tag: null,
    });
    setUnresolvedTagId('');
    setTagProblem(null);
    applyFilters(INITIAL_CLIENT_LIST_FILTERS);
  }

  function onClearTag() {
    setValue('tag', null, { shouldDirty: true });
    setUnresolvedTagId('');
    setTagProblem(null);
  }

  return {
    list,
    pagination,
    searchTerm: filters.search,
    filterForm,
    hasPendingFilters:
      draft.search !== filters.search ||
      draft.status !== filters.status ||
      (draft.tag?.id ?? unresolvedTagId) !== filters.tagId ||
      draft.birthdayMonth !== filters.birthdayMonth,
    hasAppliedFilters: hasClientListFilters(filters),
    canClearFilters:
      hasClientListFilters(filters) ||
      hasClientListFilters(toFilterQuery(filterForm.getValues(), unresolvedTagId)),
    canClearTag: !!draft.tag || unresolvedTagId !== '',
    isLoadingTag: unresolvedTagId !== '' && tagProblem === null,
    tagProblem,
    onClearTag,
    onRetryTag: () => setTagProblem(null),
    onFiltersSubmit,
    onClearFilters,
  };
}
