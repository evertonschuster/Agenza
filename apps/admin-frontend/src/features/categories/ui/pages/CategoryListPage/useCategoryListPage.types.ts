import type { SubmitEvent } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { ListSectionProps } from '@/widgets/list-section';
import type { Category } from '../../../model/category';
import type { CategoryListFilters } from '../../../model/categoryListFilters';

export interface UseCategoryListPageResult {
  list: Pick<ListSectionProps<Category>, 'status' | 'items' | 'failure'>;
  searchTerm: string;
  filterForm: UseFormReturn<CategoryListFilters>;
  canClearFilters: boolean;
  onFiltersSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
  onClearFilters: () => void;
}
