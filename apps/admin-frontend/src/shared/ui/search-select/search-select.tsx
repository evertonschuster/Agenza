import { useEffect, useRef, useState } from 'react';
import { XIcon } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { DEFAULT_PAGE_SIZE } from '@/shared/pagination/paging';
import { Button } from '@/shared/ui/button';
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxCollection,
  ComboboxContent,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxList,
  ComboboxTrigger,
} from '@/shared/ui/combobox';
import { SearchSelectAnnouncement } from './components/search-select-announcement';
import { SearchSelectCreateButton } from './components/search-select-create-button';
import { SearchSelectCreateRow } from './components/search-select-create-row';
import { SearchSelectCreationSlot } from './components/search-select-creation-slot';
import { SearchSelectEmpty } from './components/search-select-empty';
import { SearchSelectError } from './components/search-select-error';
import { SearchSelectLimitNotice } from './components/search-select-limit-notice';
import { SearchSelectSelection } from './components/search-select-selection';
import { SearchSelectSkeleton } from './components/search-select-skeleton';
import { keepKeysInPicker } from './keep-keys-in-picker';
import type { SearchSelectItem, SearchSelectProps } from './search-select.types';
import { useLoadMoreNearEnd } from './use-load-more-near-end';
import { useSearchOptions } from './use-search-options';
import { useSelectedSearchItem } from './use-selected-search-item';
import { useSearchSelectCreation } from './use-search-select-creation';

const renderName = (item: SearchSelectItem) => (
  <span className="min-w-0 truncate">{item.name}</span>
);
const sameItem = (item: SearchSelectItem, chosen: SearchSelectItem) => item.id === chosen.id;
const itemId = (item: SearchSelectItem) => item.id;
const itemName = (item: SearchSelectItem) => item.name;

function SearchSelect<T extends SearchSelectItem>(props: SearchSelectProps<T>) {
  const {
    selection,
    loadItems,
    loadItem,
    value: chosen,
    onValueChange,
    renderItem = renderName,
    creation,
    maxSelected,
    pageSize = DEFAULT_PAGE_SIZE,
    placeholder = 'Selecione ou busque',
    emptyMessage = 'Nenhuma opção disponível.',
    errorMessage = 'Não foi possível carregar as opções.',
    disabled = false,
    inputRef,
    onBlur,
    className,
    ...inputProps
  } = props;
  const single = selection === 'single';
  const selected = useSelectedSearchItem({ id: loadItem ? chosen : '', loadItem });
  const singleValue = loadItem ? selected.item : (chosen as T | null);
  const value: T[] = single ? (singleValue ? [singleValue] : []) : (chosen ?? []);
  const options = useSearchOptions({ loadItems, pageSize });
  const { phase } = options;
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLDivElement | null>(null);
  const list = useRef<HTMLDivElement | null>(null);
  const loadMoreNearEnd = useLoadMoreNearEnd({
    list,
    items: options.items,
    loadMore: options.loadMore,
  });
  const selectedIds = new Set(value.map(itemId));
  const reachedLimit =
    !single && maxSelected !== undefined && value.length >= maxSelected ? maxSelected : null;
  const blocked = disabled || selected.isLoading || reachedLimit !== null;
  let inputPlaceholder = placeholder;
  if (selected.isLoading) inputPlaceholder = 'Carregando seleção...';
  else if (selected.problem) inputPlaceholder = 'Seleção indisponível';

  function change(next: T | T[] | null) {
    if (loadItem) {
      const item = next as T | null;
      selected.remember(item);
      onValueChange(item?.id ?? '');
    } else {
      (onValueChange as (value: T | T[] | null) => void)(next);
    }
  }
  const creating = useSearchSelectCreation({
    creation,
    value,
    onValueChange: (next) => change(single ? (next.at(-1) ?? null) : next),
    blocked,
    closePicker: () => changeOpen(false),
    anchor,
  });

  function changeOpen(next: boolean) {
    setOpen(next);
    if (next) options.open();
    else options.cancel();
  }

  useEffect(() => {
    if (phase.kind !== 'loadingNext') return;
    const node = list.current;
    node?.scrollTo?.({ top: node.scrollHeight });
  }, [phase.kind]);

  return (
    <>
      {/* Outside the Combobox: React events climb out of portals and would reach the chips and
          input. Before it: as the last sibling it would shift the field wrapper's spacing. */}
      {creation && creating.request && (
        <SearchSelectCreationSlot creation={creation} request={creating.request} />
      )}
      <Combobox<T, boolean>
        {...(single
          ? { value: singleValue, onValueChange: change, itemToStringLabel: itemName }
          : { multiple: true, value, onValueChange: change })}
        items={options.items}
        filter={null}
        isItemEqualToValue={sameItem}
        itemToStringValue={itemId}
        open={open}
        onOpenChange={changeOpen}
        onOpenChangeComplete={(isOpen) => {
          if (!isOpen) options.reset();
        }}
        onInputValueChange={(typed, details) => {
          const searching = details.reason === 'input-change';
          if (single && searching && typed === '') change(null);
          if (creation) creating.setTyped(single && !searching ? '' : typed);
          if (searching) options.search(typed);
        }}
        disabled={disabled || selected.isLoading}
      >
        <ComboboxChips
          ref={anchor}
          aria-busy={selected.isLoading}
          className={cn('w-full pointer-coarse:min-h-11', className)}
        >
          {!single &&
            value.map((item) => (
              <ComboboxChip key={item.id} removeLabel={`Remover ${item.name}`}>
                {renderItem(item)}
              </ComboboxChip>
            ))}
          <ComboboxChipsInput
            ref={inputRef}
            onBlur={onBlur}
            onKeyDown={keepKeysInPicker}
            placeholder={inputPlaceholder}
            {...inputProps}
          />
          {creation && (
            <SearchSelectCreateButton
              label={creation.actionLabel}
              disabled={blocked}
              reachedLimit={reachedLimit}
              onCreate={creating.start}
              onPress={creating.remember}
              onRelease={creating.forget}
            />
          )}
          {single && chosen && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Limpar seleção"
              disabled={disabled}
              onClick={() => change(null)}
            >
              <XIcon aria-hidden="true" />
            </Button>
          )}
          <ComboboxTrigger
            aria-label="Mostrar opções"
            render={<Button variant="ghost" size="icon-xs" />}
          />
        </ComboboxChips>
        <ComboboxContent anchor={anchor} className="flex flex-col">
          <SearchSelectAnnouncement phase={phase} reachedLimit={reachedLimit} />
          <SearchSelectLimitNotice reachedLimit={reachedLimit} />
          <ComboboxList
            ref={list}
            onScroll={loadMoreNearEnd}
            aria-busy={phase.kind === 'loadingFirst' || phase.kind === 'loadingNext'}
            className="min-h-0 flex-1"
          >
            <ComboboxCollection>
              {(item: T) => (
                <ComboboxItem
                  key={item.id}
                  value={item}
                  disabled={reachedLimit !== null && !selectedIds.has(item.id)}
                  className="pr-8 pointer-coarse:min-h-10"
                >
                  {renderItem(item)}
                  <ComboboxItemIndicator />
                </ComboboxItem>
              )}
            </ComboboxCollection>
            {phase.kind === 'loadingNext' && <SearchSelectSkeleton rows={2} />}
          </ComboboxList>
          <SearchSelectEmpty
            settled={phase.kind === 'ready'}
            searched={options.searched}
            emptyMessage={emptyMessage}
          />
          {phase.kind === 'loadingFirst' && <SearchSelectSkeleton rows={3} />}
          {phase.kind === 'failed' && (
            <SearchSelectError
              problem={phase.problem}
              errorMessage={errorMessage}
              onRetry={options.retry}
            />
          )}
          {creation && (
            <SearchSelectCreateRow
              label={creating.label}
              emphasized={phase.kind === 'ready' && options.items.length === 0}
              disabled={blocked}
              onCreate={creating.start}
            />
          )}
          {!single && (
            <SearchSelectSelection
              selected={value.length}
              maxSelected={maxSelected}
              disabled={disabled}
              onClear={() => change([])}
            />
          )}
        </ComboboxContent>
      </Combobox>
      {selected.isLoading && <output className="sr-only">Carregando seleção.</output>}
      {selected.problem && (
        <SearchSelectError
          problem={selected.problem}
          errorMessage="Não foi possível carregar a opção selecionada."
          onRetry={selected.retry}
        />
      )}
    </>
  );
}

export { SearchSelect };
