import type { SubmitEvent } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type {
  PaginatedListSectionPaging,
  PaginatedListState,
} from '@/widgets/paginated-list-section';
import type { Category } from '../../../model/category';
import type { CategoryListFilters } from '../../../model/categoryListFilters';

export interface UseCategoryListPageResult {
  list: PaginatedListState<Category>;
  pagination: PaginatedListSectionPaging;
  searchTerm: string;
  filterForm: UseFormReturn<CategoryListFilters>;
  canClearFilters: boolean;
  onFiltersSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
  onClearFilters: () => void;
}
