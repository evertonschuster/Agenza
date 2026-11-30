import { SearchIcon, XIcon } from 'lucide-react';
import { SearchField } from '@/shared/form/fields';
import { Button } from '@/shared/ui/button';
import {
  SERVICE_SEARCH_MAX_LENGTH,
  type ServiceListFilters,
} from '../../../../model/serviceListFilters';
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
      <div className="flex flex-col gap-2 @pagination:flex-row @pagination:flex-wrap @pagination:items-center">
        <SearchField<ServiceListFilters>
          name="search"
          label="Buscar serviços por nome"
          placeholder="Buscar por nome..."
          maxLength={SERVICE_SEARCH_MAX_LENGTH}
          labelPlacement="inline"
          className="@pagination:min-w-64 @pagination:flex-1"
        />
        <Button
          type="submit"
          variant={hasPendingFilters ? 'default' : 'outline'}
          className="pointer-coarse:h-11"
        >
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
