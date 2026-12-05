import { XIcon } from 'lucide-react';
import { TAG_SEARCH_MAX_LENGTH, tagsRepository } from '@/features/tags';
import { ControlledField } from '@/shared/form/fields';
import { Button } from '@/shared/ui/button';
import { ProblemCode } from '@/shared/ui/problem-code';
import { SearchSelect } from '@/shared/ui/search-select';
import type { ClientListFilters } from '../../../../model/clientListFilters';
import type { UseClientListPageResult } from '../useClientListPage.types';

type ClientTagFilterProps = Pick<
  UseClientListPageResult,
  'selectedTag' | 'isLoadingTag' | 'tagProblem' | 'onTagChange' | 'onRetryTag'
>;

export function ClientTagFilter(props: ClientTagFilterProps) {
  const { selectedTag, isLoadingTag, tagProblem, onTagChange, onRetryTag } = props;

  return (
    <div className="min-w-0 space-y-2" aria-busy={isLoadingTag}>
      <ControlledField<ClientListFilters, 'tagId'> name="tagId" label="Etiqueta">
        {(field, controlProps) => (
          <div className="flex items-center gap-1">
            <SearchSelect
              {...controlProps}
              selection="single"
              value={selectedTag}
              onValueChange={onTagChange}
              inputRef={field.ref}
              onBlur={field.onBlur}
              disabled={isLoadingTag || field.disabled}
              loadItems={tagsRepository.list}
              maxLength={TAG_SEARCH_MAX_LENGTH}
              placeholder={
                isLoadingTag
                  ? 'Carregando etiqueta...'
                  : tagProblem
                    ? 'Etiqueta indisponível'
                    : 'Todas as etiquetas'
              }
              emptyMessage="Nenhuma etiqueta cadastrada."
              errorMessage="Não foi possível carregar as etiquetas."
            />
            {field.value && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Limpar etiqueta"
                onClick={() => onTagChange(null)}
              >
                <XIcon aria-hidden="true" />
              </Button>
            )}
          </div>
        )}
      </ControlledField>
      {isLoadingTag && (
        <p role="status" className="sr-only">
          Carregando etiqueta selecionada.
        </p>
      )}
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
  );
}
