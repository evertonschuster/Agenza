import { SearchIcon, XIcon } from 'lucide-react';
import { SearchField } from '@/shared/form/fields';
import { Button } from '@/shared/ui/button';
import { CATEGORY_SEARCH_MAX_LENGTH } from '../../../../model/category';
import type { CategoryListFilters } from '../../../../model/categoryListFilters';
import type { UseCategoryListPageResult } from '../useCategoryListPage.types';

type CategoryListFilterBarProps = Pick<
  UseCategoryListPageResult,
  'canClearFilters' | 'onFiltersSubmit' | 'onClearFilters'
>;

export function CategoryListFilterBar(props: CategoryListFilterBarProps) {
  const { canClearFilters, onFiltersSubmit, onClearFilters } = props;

  return (
    <form onSubmit={onFiltersSubmit} role="search" className="@container">
      <div className="flex flex-col gap-2 @pagination:flex-row @pagination:flex-wrap @pagination:items-center">
        <SearchField<CategoryListFilters>
          name="search"
          label="Buscar categorias por nome"
          placeholder="Buscar categorias por nome..."
          maxLength={CATEGORY_SEARCH_MAX_LENGTH}
          labelPlacement="inline"
          className="@pagination:min-w-64 @pagination:flex-1"
        />
        <Button type="submit" variant="outline" className="pointer-coarse:h-11">
          <SearchIcon aria-hidden="true" data-icon="inline-start" />
          Buscar
        </Button>
        {canClearFilters && (
          <Button
            type="button"
            variant="ghost"
            onClick={onClearFilters}
            className="text-muted-foreground pointer-coarse:h-11"
          >
            <XIcon aria-hidden="true" data-icon="inline-start" />
            Limpar filtros
          </Button>
        )}
      </div>
    </form>
  );
}
