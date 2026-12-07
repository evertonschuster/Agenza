import { SearchIcon, XIcon } from 'lucide-react';
import { SearchField, SelectField } from '@/shared/form/fields';
import { Button } from '@/shared/ui/button';
import { CLIENT_SEARCH_MAX_LENGTH } from '../../../../model/client';
import {
  CLIENT_STATUS_FILTER_OPTIONS,
  CLIENT_BIRTHDAY_MONTH_OPTIONS,
} from '../../../../model/clientListQuery';
import type { ClientListFormValues, UseClientListPageResult } from '../useClientListPage.types';
import { ClientTagFilter } from './ClientTagFilter';

type ClientListFilterBarProps = Pick<
  UseClientListPageResult,
  | 'hasPendingFilters'
  | 'canClearFilters'
  | 'onFiltersSubmit'
  | 'onClearFilters'
  | 'selectedTag'
  | 'isLoadingTag'
  | 'tagProblem'
  | 'onTagChange'
  | 'onRetryTag'
>;

export function ClientListFilterBar({
  hasPendingFilters,
  canClearFilters,
  onFiltersSubmit,
  onClearFilters,
  ...tagFilter
}: ClientListFilterBarProps) {
  return (
    <form onSubmit={onFiltersSubmit} role="search" className="@container">
      <div className="space-y-3">
        <SearchField<ClientListFormValues>
          name="search"
          label="Buscar pessoas"
          placeholder="Nome, e-mail, CPF ou telefone"
          maxLength={CLIENT_SEARCH_MAX_LENGTH}
        />
        <div className="grid gap-3 @pagination:grid-cols-2 @3xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.1fr)_minmax(0,1.1fr)_auto]">
          <SelectField<ClientListFormValues, 'status'>
            name="status"
            label="Situação"
            options={CLIENT_STATUS_FILTER_OPTIONS}
          />
          <ClientTagFilter {...tagFilter} />
          <SelectField<ClientListFormValues, 'birthdayMonth'>
            name="birthdayMonth"
            label="Aniversariantes"
            options={CLIENT_BIRTHDAY_MONTH_OPTIONS}
          />
          <div className="flex items-start gap-1 @pagination:pt-5">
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
        </div>
        <p className="min-h-5 text-xs text-muted-foreground" aria-live="polite">
          {hasPendingFilters ? 'Há filtros alterados. Clique em Buscar para aplicar.' : ''}
        </p>
      </div>
    </form>
  );
}
