import { useEffect, useRef, type SubmitEvent } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { categoriesRepository } from '@/features/categories';
import { tagsRepository } from '@/features/tags';
import type { ApiResult } from '@/shared/api/servicesFacade';
import { useSearchParamsState } from '@/shared/hooks/useSearchParamsState';
import { useTopic } from '@/shared/pubsub/useTopic';
import { toast } from '@/shared/ui/toast';
import { usePaginatedList } from '@/widgets/paginated-list-section';
import { servicesRepository } from '../../../api/servicesRepository';
import { serviceCreated, serviceDeleted, serviceUpdated } from '../../../model/serviceEvents';
import {
  INITIAL_SERVICE_LIST_FILTERS,
  INITIAL_SERVICE_LIST_QUERY,
  toServiceListQuery,
} from '../../../model/serviceListFilters';
import {
  toServiceListFilters,
  toServiceListFilterValues,
  type ServiceListFilterValues,
} from './serviceListFilterForm';
import type { UseServiceListPageResult } from './useServiceListPage.types';

export function useServiceListPage(): UseServiceListPageResult {
  const [query, setQuery] = useSearchParamsState(INITIAL_SERVICE_LIST_QUERY);
  const { filters, applyFilters, refetch, list, pagination } = usePaginatedList({
    state: [
      {
        ...query,
        status: query.status === 'inactive' || query.status === 'all' ? query.status : 'active',
      },
      setQuery,
    ],
    fetchPage: (query, signal) => servicesRepository.list(toServiceListQuery(query), signal),
  });
  const filterForm = useForm<ServiceListFilterValues>({
    defaultValues: toServiceListFilterValues(filters),
  });
  const values = useWatch({ control: filterForm.control });
  const { getValues, setValue } = filterForm;
  const initialSelection = useRef({ categoryId: filters.categoryId, tagId: filters.tagId });

  useEffect(() => {
    const controller = new AbortController();

    function hydrate(
      field: 'category' | 'tag',
      id: string,
      load: (id: string, signal: AbortSignal) => Promise<ApiResult<{ id: string; name: string }>>,
    ) {
      if (!id) return;

      void load(id, controller.signal).then((result) => {
        if (controller.signal.aborted || getValues(field)?.id !== id) return;
        if (result.ok) {
          setValue(field, result.data);
          return;
        }

        setValue(field, {
          id,
          name: field === 'category' ? 'Categoria indisponível' : 'Etiqueta indisponível',
        });
        toast.serverError(
          field === 'category'
            ? 'Não foi possível carregar a categoria selecionada'
            : 'Não foi possível carregar a etiqueta selecionada',
          result.error,
        );
      });
    }

    hydrate('category', initialSelection.current.categoryId, categoriesRepository.get);
    hydrate('tag', initialSelection.current.tagId, tagsRepository.get);
    return () => controller.abort();
  }, [getValues, setValue]);

  const hasPendingFilters =
    values.search !== filters.search ||
    values.status !== filters.status ||
    (values.category?.id ?? '') !== filters.categoryId ||
    (values.tag?.id ?? '') !== filters.tagId;

  useTopic(serviceCreated, refetch);
  useTopic(serviceUpdated, refetch);
  useTopic(serviceDeleted, refetch);

  function onFiltersSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = toServiceListFilters(filterForm.getValues());
    filterForm.setValue('search', next.search);
    applyFilters(next);
  }

  function onClearFilters() {
    filterForm.reset(toServiceListFilterValues(INITIAL_SERVICE_LIST_FILTERS));
    applyFilters(INITIAL_SERVICE_LIST_FILTERS);
  }

  return {
    list,
    pagination,
    searchTerm: filters.search,
    hasFilters: filters.status !== 'all' || Boolean(filters.categoryId || filters.tagId),
    filterForm,
    hasPendingFilters,
    canClearFilters:
      hasPendingFilters ||
      Boolean(filters.search || filters.categoryId || filters.tagId) ||
      filters.status !== INITIAL_SERVICE_LIST_FILTERS.status,
    onFiltersSubmit,
    onClearFilters,
  };
}
