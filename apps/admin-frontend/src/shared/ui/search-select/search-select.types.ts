import type { ReactNode, Ref, RefObject } from 'react';
import type { Combobox as ComboboxPrimitive } from '@base-ui/react';
import type { ApiProblem, ApiResult } from '@/shared/api/servicesFacade';
import type { PagedResult, Paging } from '@/shared/pagination/paging';

interface SearchSelectItem {
  id: string;
  name: string;
}

type SearchItemsQuery = { search: string } & Paging;

type SearchPage<T> = ApiResult<PagedResult<T>>;

type LoadSearchItems<T> = (query: SearchItemsQuery, signal: AbortSignal) => Promise<SearchPage<T>>;
type LoadSearchItem<T> = (id: string, signal: AbortSignal) => Promise<ApiResult<T>>;

interface SearchSelectCreationRequest<T> {
  text: string;
  finalFocus: () => HTMLElement | null;
  complete: (created: T) => void;
  cancel: () => void;
}

interface SearchSelectCreation<T extends SearchSelectItem> {
  actionLabel: string;
  actionLabelFor: (text: string) => string;
  render: (request: SearchSelectCreationRequest<T>) => ReactNode;
}

interface SearchSelectBaseProps<T extends SearchSelectItem> {
  loadItems: LoadSearchItems<T>;
  renderItem?: ((item: T) => ReactNode) | undefined;
  creation?: SearchSelectCreation<T> | undefined;
  pageSize?: number | undefined;
  maxLength?: number | undefined;
  placeholder?: string | undefined;
  emptyMessage?: string | undefined;
  errorMessage?: string | undefined;
  disabled?: boolean | undefined;
  inputRef?: Ref<HTMLInputElement> | undefined;
  onBlur?: (() => void) | undefined;
  'aria-invalid'?: boolean | undefined;
  'aria-describedby'?: string | undefined;
  className?: string | undefined;
}

interface SearchSelectMultipleProps<T extends SearchSelectItem> {
  selection?: 'multiple' | undefined;
  value: T[];
  onValueChange: (value: T[]) => void;
  maxSelected?: number | undefined;
  loadItem?: undefined;
}

interface SearchSelectSingleProps<T extends SearchSelectItem> {
  selection: 'single';
  value: T | null;
  onValueChange: (value: T | null) => void;
  maxSelected?: undefined;
  loadItem?: undefined;
}

interface SearchSelectSingleIdProps<T extends SearchSelectItem> {
  selection: 'single';
  value: string;
  onValueChange: (value: string) => void;
  loadItem: LoadSearchItem<T>;
  maxSelected?: undefined;
}

type SearchSelectOwnProps<T extends SearchSelectItem> = SearchSelectBaseProps<T> &
  (SearchSelectMultipleProps<T> | SearchSelectSingleProps<T> | SearchSelectSingleIdProps<T>);

type SearchSelectName =
  { 'aria-label': string; id?: string | undefined } | { id: string; 'aria-label'?: undefined };

type SearchSelectProps<T extends SearchSelectItem> = SearchSelectOwnProps<T> & SearchSelectName;

type SearchSelectFieldBaseProps<T extends SearchSelectItem> = SearchSelectBaseProps<T> &
  SearchSelectName &
  (
    | { selection: 'single'; loadItem?: LoadSearchItem<T>; maxSelected?: undefined }
    | { selection?: 'multiple'; loadItem?: undefined; maxSelected?: number }
  );

interface UseSelectedSearchItemArgs<T> {
  id: string;
  loadItem: LoadSearchItem<T> | undefined;
}

type SearchPhase =
  | { kind: 'loadingFirst' }
  | { kind: 'loadingNext' }
  | { kind: 'failed'; problem: ApiProblem; retry: SearchItemsQuery }
  | { kind: 'ready' };

interface SearchOptionsState<T> {
  searched: string;
  items: readonly T[];
  next: SearchItemsQuery | null;
  phase: SearchPhase;
}

type SearchTimer = ReturnType<typeof setTimeout> | undefined;

interface UseSearchOptionsArgs<T> {
  loadItems: LoadSearchItems<T>;
  pageSize: number;
}

interface UseLoadMoreNearEndArgs {
  list: RefObject<HTMLElement | null>;
  items: readonly unknown[];
  loadMore: () => void;
}

type SearchInputKeyDown = NonNullable<ComboboxPrimitive.Input.Props['onKeyDown']>;

interface SearchSelectAnnouncementProps {
  readonly phase: SearchPhase;
  readonly reachedLimit: number | null;
}

interface SearchSelectLimitNoticeProps {
  readonly reachedLimit: number | null;
}

interface SearchSelectEmptyProps {
  readonly settled: boolean;
  readonly searched: string;
  readonly emptyMessage: string;
}

interface SearchSelectErrorProps {
  readonly problem: ApiProblem;
  readonly errorMessage: string;
  readonly onRetry: () => void;
}

interface SearchSelectSkeletonProps {
  readonly rows: number;
}

interface SearchSelectSelectionProps {
  readonly selected: number;
  readonly maxSelected: number | undefined;
  readonly disabled: boolean;
  readonly onClear: () => void;
}

interface SearchSelectCreateButtonProps {
  readonly label: string;
  readonly disabled: boolean;
  readonly reachedLimit: number | null;
  readonly onCreate: () => void;
  readonly onPress: () => void;
  readonly onRelease: () => void;
}

interface UseSearchSelectCreationArgs<T extends SearchSelectItem> {
  creation: SearchSelectCreation<T> | undefined;
  value: T[];
  onValueChange: (value: T[]) => void;
  blocked: boolean;
  closePicker: () => void;
  anchor: RefObject<HTMLElement | null>;
}

interface SearchSelectCreationSlotProps<T extends SearchSelectItem> {
  readonly creation: SearchSelectCreation<T>;
  readonly request: SearchSelectCreationRequest<T>;
}

interface SearchSelectCreateRowProps {
  readonly label: string;
  readonly emphasized: boolean;
  readonly disabled: boolean;
  readonly onCreate: () => void;
}

export type {
  SearchSelectCreateButtonProps,
  SearchSelectCreateRowProps,
  SearchSelectCreation,
  SearchSelectCreationRequest,
  SearchSelectCreationSlotProps,
  LoadSearchItems,
  LoadSearchItem,
  SearchInputKeyDown,
  SearchItemsQuery,
  SearchOptionsState,
  SearchPhase,
  SearchSelectAnnouncementProps,
  SearchSelectEmptyProps,
  SearchSelectFieldBaseProps,
  SearchSelectErrorProps,
  SearchSelectItem,
  SearchSelectLimitNoticeProps,
  SearchSelectSkeletonProps,
  SearchSelectProps,
  SearchSelectSelectionProps,
  SearchTimer,
  UseLoadMoreNearEndArgs,
  UseSearchOptionsArgs,
  UseSearchSelectCreationArgs,
  UseSelectedSearchItemArgs,
};
