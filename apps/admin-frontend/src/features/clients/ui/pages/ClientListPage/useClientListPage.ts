import { useEffect, useState, type SubmitEvent } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { tagsRepository, type TagSummary } from '@/features/tags';
import type { ApiResult } from '@/shared/api/servicesFacade';
import { useSearchParamsState } from '@/shared/hooks/useSearchParamsState';
import { useTopic } from '@/shared/pubsub/useTopic';
import { usePaginatedList } from '@/widgets/paginated-list-section';
import { clientsRepository } from '../../../api/clientsRepository';
import { clientCreated, clientDeleted, clientUpdated } from '../../../model/clientEvents';
import {
  INITIAL_CLIENT_LIST_FILTERS,
  INITIAL_CLIENT_LIST_QUERY,
  hasClientListFilters,
  normalizeClientListQuery,
  type ClientListFilters,
} from '../../../model/clientListFilters';
import type { UseClientListPageResult } from './useClientListPage.types';

export function useClientListPage(): UseClientListPageResult {
  const [query, setQuery] = useSearchParamsState(INITIAL_CLIENT_LIST_QUERY);
  const { filters, applyFilters, refetch, list, pagination } = usePaginatedList({
    state: [normalizeClientListQuery(query), setQuery],
    fetchPage: ({ tagId, birthdayMonth, ...query }, signal) =>
      clientsRepository.list(
        {
          ...query,
          ...(tagId ? { tagId } : {}),
          ...(birthdayMonth ? { birthdayMonth } : {}),
        },
        signal,
      ),
  });
  const filterForm = useForm<ClientListFilters>({ defaultValues: filters });
  const draft = useWatch({ control: filterForm.control });
  const tagId = draft.tagId ?? '';
  const [tagResult, setTagResult] = useState<{ id: string; result: ApiResult<TagSummary> } | null>(
    null,
  );
  const currentTagResult = tagResult?.id === tagId ? tagResult.result : null;

  useEffect(() => {
    if (!tagId || tagResult?.id === tagId) return;
    const controller = new AbortController();
    void tagsRepository.get(tagId, controller.signal).then((result) => {
      if (!controller.signal.aborted) setTagResult({ id: tagId, result });
    });
    return () => controller.abort();
  }, [tagId, tagResult]);

  useTopic(clientCreated, refetch);
  useTopic(clientUpdated, refetch);
  useTopic(clientDeleted, refetch);

  function onFiltersSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    applyFilters(filterForm.getValues());
  }

  function onClearFilters() {
    filterForm.reset(INITIAL_CLIENT_LIST_FILTERS);
    applyFilters(INITIAL_CLIENT_LIST_FILTERS);
  }

  function onTagChange(tag: TagSummary | null) {
    if (tag) setTagResult({ id: tag.id, result: { ok: true, data: tag } });
    filterForm.setValue('tagId', tag?.id ?? '', { shouldDirty: true });
  }

  return {
    list,
    pagination,
    searchTerm: filters.search,
    filterForm,
    hasPendingFilters:
      draft.search !== filters.search ||
      draft.status !== filters.status ||
      draft.tagId !== filters.tagId ||
      draft.birthdayMonth !== filters.birthdayMonth,
    hasAppliedFilters: hasClientListFilters(filters),
    canClearFilters: hasClientListFilters(filters) || hasClientListFilters(filterForm.getValues()),
    selectedTag: currentTagResult?.ok ? currentTagResult.data : null,
    isLoadingTag: tagId !== '' && currentTagResult === null,
    tagProblem: currentTagResult && !currentTagResult.ok ? currentTagResult.error : null,
    onTagChange,
    onRetryTag: () => setTagResult(null),
    onFiltersSubmit,
    onClearFilters,
  };
}
