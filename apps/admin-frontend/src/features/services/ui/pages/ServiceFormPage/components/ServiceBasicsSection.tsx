import {
  CATEGORY_SEARCH_MAX_LENGTH,
  CategoryCreationDialog,
  categoriesRepository,
  type Category,
} from '@/features/categories';
import {
  TAG_SEARCH_MAX_LENGTH,
  TagBadge,
  TagCreationDialog,
  tagsRepository,
  type TagSummary,
} from '@/features/tags';
import { SearchSelectField, TextField, TextareaField } from '@/shared/form/fields';
import { PageSection } from '@/widgets/page-section';
import { SERVICE_DESCRIPTION_MAX_LENGTH, SERVICE_NAME_MAX_LENGTH } from '../../../../model/service';
import type { ServiceFormFieldValues } from '../serviceForm';

function ServiceBasicsSection() {
  return (
    <PageSection title="Dados do serviço" hideTitle>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="md:col-span-2">
          <TextField<ServiceFormFieldValues>
            name="name"
            label="Nome"
            hint="obrigatório"
            maxLength={SERVICE_NAME_MAX_LENGTH}
            placeholder="Ex.: Sessão de fisioterapia"
            autoComplete="off"
            autoFocus
          />
        </div>

        <div className="md:col-span-2">
          <TextareaField<ServiceFormFieldValues>
            name="description"
            label="Descrição"
            hint={`opcional · até ${SERVICE_DESCRIPTION_MAX_LENGTH} caracteres`}
            maxLength={SERVICE_DESCRIPTION_MAX_LENGTH}
            placeholder="O que está incluído neste atendimento."
          />
        </div>

        <SearchSelectField<ServiceFormFieldValues, Category>
          name="category"
          label="Categoria"
          hint="opcional"
          selection="single"
          loadItems={categoriesRepository.list}
          maxLength={CATEGORY_SEARCH_MAX_LENGTH}
          placeholder="Selecione ou busque uma categoria"
          emptyMessage="Nenhuma categoria cadastrada."
          errorMessage="Não foi possível carregar as categorias."
          creation={{
            actionLabel: 'Nova categoria',
            actionLabelFor: (text) => `Criar categoria «${text}»`,
            render: (request) => (
              <CategoryCreationDialog
                name={request.text}
                onCreated={request.complete}
                onCancel={request.cancel}
                finalFocus={request.finalFocus}
              />
            ),
          }}
        />

        <SearchSelectField<ServiceFormFieldValues, TagSummary>
          name="tags"
          label="Etiquetas"
          hint="opcional"
          loadItems={tagsRepository.list}
          renderItem={(tag) => <TagBadge tag={tag} />}
          maxLength={TAG_SEARCH_MAX_LENGTH}
          placeholder="Selecione ou busque etiquetas"
          emptyMessage="Nenhuma etiqueta cadastrada."
          errorMessage="Não foi possível carregar as etiquetas."
          creation={{
            actionLabel: 'Nova etiqueta',
            actionLabelFor: (text) => `Criar etiqueta «${text}»`,
            render: (request) => (
              <TagCreationDialog
                name={request.text}
                onCreated={request.complete}
                onCancel={request.cancel}
                finalFocus={request.finalFocus}
              />
            ),
          }}
        />
      </div>
    </PageSection>
  );
}

export { ServiceBasicsSection };
