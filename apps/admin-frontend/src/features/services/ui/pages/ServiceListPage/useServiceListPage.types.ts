import type { SubmitEvent } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type {
  PaginatedListSectionPaging,
  PaginatedListState,
} from '@/widgets/paginated-list-section';
import type { Service } from '../../../model/service';
import type { ServiceListFilters } from '../../../model/serviceListFilters';

export interface UseServiceListPageResult {
  list: PaginatedListState<Service>;
  pagination: PaginatedListSectionPaging;
  searchTerm: string;
  filterForm: UseFormReturn<ServiceListFilters>;
  hasPendingFilters: boolean;
  canClearFilters: boolean;
  onFiltersSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
  onClearFilters: () => void;
}
