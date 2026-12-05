import type { SubmitEvent } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { TagSummary } from '@/features/tags';
import type { ApiProblem } from '@/shared/api/servicesFacade';
import type {
  PaginatedListSectionPaging,
  PaginatedListState,
} from '@/widgets/paginated-list-section';
import type { ClientListItem } from '../../../model/clientList';
import type { ClientListFilters } from '../../../model/clientListFilters';

export interface UseClientListPageResult {
  list: PaginatedListState<ClientListItem>;
  pagination: PaginatedListSectionPaging;
  searchTerm: string;
  filterForm: UseFormReturn<ClientListFilters>;
  hasPendingFilters: boolean;
  hasAppliedFilters: boolean;
  canClearFilters: boolean;
  selectedTag: TagSummary | null;
  isLoadingTag: boolean;
  tagProblem: ApiProblem | null;
  onTagChange: (tag: TagSummary | null) => void;
  onRetryTag: () => void;
  onFiltersSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
  onClearFilters: () => void;
}
