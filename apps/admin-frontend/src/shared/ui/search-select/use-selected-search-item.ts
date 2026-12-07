import { useEffect, useState } from 'react';
import type { ApiResult } from '@/shared/api/servicesFacade';
import type { SearchSelectItem, UseSelectedSearchItemArgs } from './search-select.types';

export function useSelectedSearchItem<T extends SearchSelectItem>(
  args: UseSelectedSearchItemArgs<T>,
) {
  const { id, loadItem } = args;
  const [loaded, setLoaded] = useState<{ id: string; result: ApiResult<T> } | null>(null);
  const result = loaded?.id === id ? loaded.result : null;

  useEffect(() => {
    if (!id || !loadItem || result) return;
    const controller = new AbortController();
    void loadItem(id, controller.signal).then((answer) => {
      if (!controller.signal.aborted) setLoaded({ id, result: answer });
    });
    return () => controller.abort();
  }, [id, loadItem, result]);

  function remember(item: T | null) {
    setLoaded(item ? { id: item.id, result: { ok: true, data: item } } : null);
  }

  return {
    item: result?.ok ? result.data : null,
    isLoading: !!id && result === null,
    problem: result && !result.ok ? result.error : null,
    retry: () => setLoaded(null),
    remember,
  };
}
