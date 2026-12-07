import { SearchIcon, XIcon } from 'lucide-react';
import { TAG_SEARCH_MAX_LENGTH, tagsRepository, type TagSummary } from '@/features/tags';
import { SearchField, SearchSelectField, SelectField } from '@/shared/form/fields';
import { Button } from '@/shared/ui/button';
import { ProblemCode } from '@/shared/ui/problem-code';
import { CLIENT_SEARCH_MAX_LENGTH } from '../../../../model/client';
import {
  CLIENT_STATUS_FILTER_OPTIONS,
  CLIENT_BIRTHDAY_MONTH_OPTIONS,
} from '../../../../model/clientListQuery';
import type { ClientListFormValues, UseClientListPageResult } from '../useClientListPage.types';

type ClientListFilterBarProps = Pick<
  UseClientListPageResult,
  | 'hasPendingFilters'
  | 'canClearFilters'
  | 'onFiltersSubmit'
  | 'onClearFilters'
  | 'canClearTag'
  | 'isLoadingTag'
  | 'tagProblem'
  | 'onClearTag'
  | 'onRetryTag'
>;

export function ClientListFilterBar({
  hasPendingFilters,
  canClearFilters,
  onFiltersSubmit,
  onClearFilters,
  canClearTag,
  isLoadingTag,
  tagProblem,
  onClearTag,
  onRetryTag,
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
          <div className="min-w-0 space-y-2" aria-busy={isLoadingTag}>
            <div className="flex items-start gap-1">
              <fieldset disabled={isLoadingTag} className="min-w-0 flex-1">
                <SearchSelectField<ClientListFormValues, TagSummary>
                  name="tag"
                  label="Etiqueta"
                  selection="single"
                  loadItems={tagsRepository.list}
                  maxLength={TAG_SEARCH_MAX_LENGTH}
                  placeholder={isLoadingTag ? 'Carregando etiqueta...' : 'Todas as etiquetas'}
                  emptyMessage="Nenhuma etiqueta cadastrada."
                  errorMessage="Não foi possível carregar as etiquetas."
                />
              </fieldset>
              {canClearTag && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="mt-5"
                  aria-label="Limpar etiqueta"
                  onClick={onClearTag}
                >
                  <XIcon aria-hidden="true" />
                </Button>
              )}
            </div>
            {isLoadingTag && <output className="sr-only">Carregando etiqueta selecionada.</output>}
            {tagProblem && (
              <div role="alert" className="space-y-1 text-sm">
                <p className="text-muted-foreground">
                  {tagProblem.status === 404
                    ? 'A etiqueta selecionada não está disponível.'
                    : 'Não foi possível carregar a etiqueta selecionada.'}
                </p>
                <ProblemCode code={tagProblem.code} />
                <Button type="button" variant="outline" size="sm" onClick={onRetryTag}>
                  Tentar carregar etiqueta novamente
                </Button>
              </div>
            )}
          </div>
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
