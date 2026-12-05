import { SearchIcon, XIcon } from 'lucide-react';
import {
  CATEGORY_SEARCH_MAX_LENGTH,
  categoriesRepository,
  type Category,
} from '@/features/categories';
import { TAG_SEARCH_MAX_LENGTH, tagsRepository } from '@/features/tags';
import { SearchField, SearchSelectField, SelectField } from '@/shared/form/fields';
import { Button } from '@/shared/ui/button';
import {
  SERVICE_SEARCH_MAX_LENGTH,
  SERVICE_STATUS_FILTER_OPTIONS,
} from '../../../../model/serviceListFilters';
import type { ServiceListFilterValues } from '../serviceListFilterForm';
import type { UseServiceListPageResult } from '../useServiceListPage.types';

type ServiceListFilterBarProps = Pick<
  UseServiceListPageResult,
  'hasPendingFilters' | 'canClearFilters' | 'onFiltersSubmit' | 'onClearFilters'
>;

export function ServiceListFilterBar({
  hasPendingFilters,
  canClearFilters,
  onFiltersSubmit,
  onClearFilters,
}: Readonly<ServiceListFilterBarProps>) {
  return (
    <form onSubmit={onFiltersSubmit} role="search" className="@container">
      <div className="grid gap-3 @pagination:grid-cols-2">
        <SearchField<ServiceListFilterValues>
          name="search"
          label="Nome ou código"
          placeholder="Buscar por nome ou código…"
          maxLength={SERVICE_SEARCH_MAX_LENGTH}
        />
        <SelectField<ServiceListFilterValues, 'status'>
          name="status"
          label="Situação"
          options={SERVICE_STATUS_FILTER_OPTIONS}
        />
        <SearchSelectField<ServiceListFilterValues, Category>
          name="category"
          label="Categoria"
          selection="single"
          loadItems={categoriesRepository.list}
          maxLength={CATEGORY_SEARCH_MAX_LENGTH}
          placeholder="Todas as categorias"
          emptyMessage="Nenhuma categoria encontrada."
          errorMessage="Não foi possível carregar as categorias."
        />
        <SearchSelectField<ServiceListFilterValues, { id: string; name: string }>
          name="tag"
          label="Etiqueta"
          selection="single"
          loadItems={tagsRepository.list}
          maxLength={TAG_SEARCH_MAX_LENGTH}
          placeholder="Todas as etiquetas"
          emptyMessage="Nenhuma etiqueta encontrada."
          errorMessage="Não foi possível carregar as etiquetas."
        />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button type="submit" className="pointer-coarse:h-11">
          <SearchIcon aria-hidden="true" data-icon="inline-start" />
          Buscar
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={onClearFilters}
          disabled={!canClearFilters}
          className="text-muted-foreground pointer-coarse:h-11"
        >
          <XIcon aria-hidden="true" data-icon="inline-start" />
          Limpar filtros
        </Button>
        {hasPendingFilters && (
          <span className="text-xs text-muted-foreground">Alterações não aplicadas</span>
        )}
      </div>
    </form>
  );
}
