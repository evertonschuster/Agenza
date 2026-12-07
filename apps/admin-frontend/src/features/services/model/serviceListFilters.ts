import { DEFAULT_PAGE_SIZE, FIRST_PAGE, type Paging } from '@/shared/pagination/paging';

export const SERVICE_SEARCH_MAX_LENGTH = 254;

export interface ServiceListFilters {
  search: string;
  ids?: string[];
}

export type ServiceListQuery = ServiceListFilters & Paging;

export const INITIAL_SERVICE_LIST_FILTERS: ServiceListFilters = { search: '' };

export const INITIAL_SERVICE_LIST_QUERY: Omit<ServiceListQuery, 'ids'> = {
  ...INITIAL_SERVICE_LIST_FILTERS,
  page: FIRST_PAGE,
  pageSize: DEFAULT_PAGE_SIZE,
};
