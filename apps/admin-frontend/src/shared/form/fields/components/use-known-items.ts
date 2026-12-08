import { useEffect, useState } from 'react';
import { FIRST_PAGE, MAX_PAGE_SIZE } from '@/shared/pagination/paging';
import type { LoadSearchItems, SearchSelectItem } from '@/shared/ui/search-select';

interface KnownItems<I extends SearchSelectItem> {
  items: ReadonlyMap<string, I>;
  pending: (id: string) => boolean;
  remember: (chosen: readonly I[]) => void;
}

function withItems<I extends SearchSelectItem>(known: ReadonlyMap<string, I>, items: readonly I[]) {
  return new Map([...known, ...items.map((item) => [item.id, item] as const)]);
}

export function useKnownItems<I extends SearchSelectItem>(
  ids: readonly string[],
  loadItems: LoadSearchItems<I>,
): KnownItems<I> {
  const [items, setItems] = useState<ReadonlyMap<string, I>>(new Map());
  const [notFound, setNotFound] = useState<ReadonlySet<string>>(new Set());
  const pending = (id: string) => !items.has(id) && !notFound.has(id);
  const wanted = ids.filter(pending).join(',');

  useEffect(() => {
    if (!wanted) return;
    const requested = wanted.split(',');
    const controller = new AbortController();
    const query = { search: '', ids: requested, page: FIRST_PAGE, pageSize: MAX_PAGE_SIZE };
    void loadItems(query, controller.signal).then((result) => {
      if (controller.signal.aborted || !result.ok) return;
      setItems((known) => withItems(known, result.data.items));
      const found = new Set(result.data.items.map((item) => item.id));
      setNotFound((known) => new Set([...known, ...requested.filter((id) => !found.has(id))]));
    });
    return () => controller.abort();
  }, [wanted, loadItems]);

  return { items, pending, remember: (chosen) => setItems((known) => withItems(known, chosen)) };
}
