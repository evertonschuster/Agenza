import { DEFAULT_PAGE_SIZE, FIRST_PAGE, type Paging } from '@/shared/pagination/paging';

export interface CategoryListFilters {
  search: string;
  ids?: string[];
}

export type CategoryListQuery = CategoryListFilters & Paging;

export const INITIAL_CATEGORY_LIST_FILTERS: CategoryListFilters = { search: '' };

export const INITIAL_CATEGORY_LIST_QUERY: Omit<CategoryListQuery, 'ids'> = {
  ...INITIAL_CATEGORY_LIST_FILTERS,
  page: FIRST_PAGE,
  pageSize: DEFAULT_PAGE_SIZE,
};
