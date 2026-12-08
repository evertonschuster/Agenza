import type { LoadSearchItems, SearchSelectItem } from './search-select.types';
import { useKnownItems } from './use-known-items';

interface UseIdSelectionArgs<I extends SearchSelectItem> {
  selected: string | string[] | null;
  single: boolean;
  loadItems: LoadSearchItems<I>;
  onChange: (next: string | string[] | null) => void;
  maxSelected?: number | undefined;
}

export function useIdSelection<I extends SearchSelectItem>(args: UseIdSelectionArgs<I>) {
  const { selected, single, loadItems, onChange, maxSelected } = args;
  const ids: string[] = [selected ?? []].flat();
  const known = useKnownItems(ids, loadItems);
  const items = ids.flatMap((id) => known.items.get(id) ?? []);

  const pending = ids.filter(known.pending);

  return {
    value: single ? (items[0] ?? null) : items,
    maxSelected: maxSelected === undefined ? undefined : Math.max(0, maxSelected - pending.length),
    onValueChange: (next: I | I[] | null) => known.remember([next ?? []].flat() as I[]),
    onIdsChange: (next: string | string[] | null, cleared = false) =>
      onChange(Array.isArray(next) && !cleared ? [...new Set([...pending, ...next])] : next),
  };
}
