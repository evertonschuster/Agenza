import type { Category } from '@/features/categories';
import type { ServiceListFilters } from '../../../model/serviceListFilters';

export interface ServiceListFilterValues extends Pick<ServiceListFilters, 'search' | 'status'> {
  category: Category | null;
  tag: { id: string; name: string } | null;
}

export function toServiceListFilters(values: ServiceListFilterValues): ServiceListFilters {
  return {
    search: values.search.trim(),
    status: values.status,
    categoryId: values.category?.id ?? '',
    tagId: values.tag?.id ?? '',
  };
}

export function toServiceListFilterValues(filters: ServiceListFilters): ServiceListFilterValues {
  return {
    search: filters.search,
    status: filters.status,
    category: filters.categoryId ? { id: filters.categoryId, name: 'Carregando categoria…' } : null,
    tag: filters.tagId ? { id: filters.tagId, name: 'Carregando etiqueta…' } : null,
  };
}
