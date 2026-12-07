import { MONTH_NAMES } from '@/shared/format/month';
import { DEFAULT_PAGE_SIZE, FIRST_PAGE, type Paging } from '@/shared/pagination/paging';
import type { StatusFilter } from '@/shared/values/status';

export const CLIENT_STATUS_FILTER_OPTIONS: readonly { value: StatusFilter; label: string }[] = [
  { value: 'active', label: 'Ativas' },
  { value: 'inactive', label: 'Inativas' },
  { value: 'all', label: 'Todas' },
];

export interface ClientListQuery extends Paging {
  search?: string;
  status?: StatusFilter;
  tagId?: string | null;
  birthdayMonth?: number | null;
}

export const INITIAL_CLIENT_LIST_FILTERS: Omit<Required<ClientListQuery>, keyof Paging> = {
  search: '',
  status: 'active',
  tagId: null,
  birthdayMonth: null,
};

export const INITIAL_CLIENT_LIST_QUERY: Required<ClientListQuery> = {
  ...INITIAL_CLIENT_LIST_FILTERS,
  page: FIRST_PAGE,
  pageSize: DEFAULT_PAGE_SIZE,
};

export const ALL_BIRTHDAY_MONTHS = 0;

export const CLIENT_BIRTHDAY_MONTH_OPTIONS = [
  { value: ALL_BIRTHDAY_MONTHS, label: 'Todos os meses' },
  ...MONTH_NAMES.map((label, index) => ({ value: index + 1, label })),
];

export function hasClientListFilters(
  filters: Omit<Required<ClientListQuery>, keyof Paging>,
): boolean {
  return (
    filters.search !== INITIAL_CLIENT_LIST_FILTERS.search ||
    filters.status !== INITIAL_CLIENT_LIST_FILTERS.status ||
    filters.tagId !== INITIAL_CLIENT_LIST_FILTERS.tagId ||
    filters.birthdayMonth !== INITIAL_CLIENT_LIST_FILTERS.birthdayMonth
  );
}
