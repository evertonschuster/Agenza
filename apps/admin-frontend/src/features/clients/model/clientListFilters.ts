import { DEFAULT_PAGE_SIZE, FIRST_PAGE, type Paging } from '@/shared/pagination/paging';
import type { Status } from '@/shared/values/status';

export type ClientStatusFilter = Status | 'all';

export const CLIENT_STATUS_FILTER_OPTIONS: readonly { value: ClientStatusFilter; label: string }[] =
  [
    { value: 'active', label: 'Ativas' },
    { value: 'inactive', label: 'Inativas' },
    { value: 'all', label: 'Todas' },
  ];

export interface ClientListFilters {
  search: string;
  status: ClientStatusFilter;
  tagId: string;
  birthdayMonth: number;
}

export type ClientListQuery = ClientListFilters & Paging;

export const INITIAL_CLIENT_LIST_FILTERS: ClientListFilters = {
  search: '',
  status: 'active',
  tagId: '',
  birthdayMonth: 0,
};

export const INITIAL_CLIENT_LIST_QUERY: ClientListQuery = {
  ...INITIAL_CLIENT_LIST_FILTERS,
  page: FIRST_PAGE,
  pageSize: DEFAULT_PAGE_SIZE,
};

const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const;

export const CLIENT_BIRTHDAY_MONTH_OPTIONS = [
  { value: 0, label: 'Todos os meses' },
  ...MONTH_NAMES.map((label, index) => ({ value: index + 1, label })),
];

const TAG_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function normalizeClientListQuery(query: ClientListQuery): ClientListQuery {
  return {
    ...query,
    status: CLIENT_STATUS_FILTER_OPTIONS.some((option) => option.value === query.status)
      ? query.status
      : INITIAL_CLIENT_LIST_FILTERS.status,
    tagId: TAG_ID_PATTERN.test(query.tagId) ? query.tagId : '',
    birthdayMonth:
      Number.isInteger(query.birthdayMonth) && query.birthdayMonth >= 1 && query.birthdayMonth <= 12
        ? query.birthdayMonth
        : 0,
  };
}

export function hasClientListFilters(filters: ClientListFilters): boolean {
  return (
    filters.search !== '' ||
    filters.status !== 'active' ||
    filters.tagId !== '' ||
    filters.birthdayMonth !== 0
  );
}
