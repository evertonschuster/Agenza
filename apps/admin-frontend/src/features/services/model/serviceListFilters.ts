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

export type ServiceListQuery = ServiceListFilters & Paging;

export const INITIAL_SERVICE_LIST_FILTERS: ServiceListFilters = {
  search: '',
  status: 'active',
  categoryId: '',
  tagId: '',
};

export const INITIAL_SERVICE_LIST_QUERY: ServiceListQuery = {
  ...INITIAL_SERVICE_LIST_FILTERS,
  page: FIRST_PAGE,
  pageSize: DEFAULT_PAGE_SIZE,
};
