import { DEFAULT_PAGE_SIZE, FIRST_PAGE, type Paging } from '@/shared/pagination/paging';
import type { StatusFilter } from '@/shared/values/status';

export const SERVICE_SEARCH_MAX_LENGTH = 254;

export interface ServiceListFilters {
  search: string;
  status: StatusFilter;
  categoryId: string;
  tagId: string;
}

export const SERVICE_STATUS_FILTER_OPTIONS: readonly { value: StatusFilter; label: string }[] = [
  { value: 'active', label: 'Ativos' },
  { value: 'inactive', label: 'Inativos' },
  { value: 'all', label: 'Todos' },
];

export type ServiceListQuery = Pick<ServiceListFilters, 'status'> &
  Partial<Pick<ServiceListFilters, 'search' | 'categoryId' | 'tagId'>> &
  Paging;

export function toServiceListQuery(query: ServiceListQuery): ServiceListQuery {
  const normalized = { ...query };
  if (!normalized.search) delete normalized.search;
  if (!normalized.categoryId) delete normalized.categoryId;
  if (!normalized.tagId) delete normalized.tagId;
  return normalized;
}

export const INITIAL_SERVICE_LIST_FILTERS: ServiceListFilters = {
  search: '',
  status: 'active',
  categoryId: '',
  tagId: '',
};

export const INITIAL_SERVICE_LIST_QUERY: ServiceListFilters & Paging = {
  ...INITIAL_SERVICE_LIST_FILTERS,
  page: FIRST_PAGE,
  pageSize: DEFAULT_PAGE_SIZE,
};
