import type { LoadSearchItems, SearchSelectItem } from './search-select.types';
import { useKnownItems } from './use-known-items';

interface UseIdSelectionArgs<I extends SearchSelectItem> {
  selected: string | string[] | null;
  single: boolean;
  loadItems: LoadSearchItems<I>;
  onChange: (next: string | string[] | null) => void;
}

export function useIdSelection<I extends SearchSelectItem>(args: UseIdSelectionArgs<I>) {
  const { selected, single, loadItems, onChange } = args;
  const ids: string[] = [selected ?? []].flat();
  const known = useKnownItems(ids, loadItems);
  const items = ids.flatMap((id) => known.items.get(id) ?? []);

  return {
    value: single ? (items[0] ?? null) : items,
    onValueChange: (next: I | I[] | null) => known.remember([next ?? []].flat() as I[]),
    onIdsChange: (next: string | string[] | null) =>
      onChange(Array.isArray(next) ? [...ids.filter(known.pending), ...next] : next),
  };
}
