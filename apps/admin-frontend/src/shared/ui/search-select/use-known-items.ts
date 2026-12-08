import { useEffect, useRef, useState } from 'react';
import { FIRST_PAGE, MAX_PAGE_SIZE } from '@/shared/pagination/paging';
import type { LoadSearchItems, SearchSelectItem } from './search-select.types';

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
  const asked = useRef(new Set<string>());
  const controller = useRef(new AbortController());
  const pending = (id: string) => !items.has(id) && !notFound.has(id);
  const wanted = ids.filter(pending).join(',');

  useEffect(() => {
    const current = new AbortController();
    const requestedIds = asked.current;
    controller.current = current;
    return () => {
      current.abort();
      requestedIds.clear();
    };
  }, []);

  useEffect(() => {
    const { signal } = controller.current;
    const requested = wanted.split(',').filter((id) => id && !asked.current.has(id));
    for (const id of requested) asked.current.add(id);
    const batches = Array.from(
      { length: Math.ceil(requested.length / MAX_PAGE_SIZE) },
      (_, index) => requested.slice(index * MAX_PAGE_SIZE, (index + 1) * MAX_PAGE_SIZE),
    );
    for (const batch of batches) {
      const query = { search: '', ids: batch, page: FIRST_PAGE, pageSize: MAX_PAGE_SIZE };
      void loadItems(query, signal).then((result) => {
        if (signal.aborted || !result.ok) return;
        setItems((known) => withItems(known, result.data.items));
        const found = new Set(result.data.items.map((item) => item.id));
        setNotFound((known) => new Set([...known, ...batch.filter((id) => !found.has(id))]));
      });
    }
  }, [wanted, loadItems]);

  return { items, pending, remember: (chosen) => setItems((known) => withItems(known, chosen)) };
}
