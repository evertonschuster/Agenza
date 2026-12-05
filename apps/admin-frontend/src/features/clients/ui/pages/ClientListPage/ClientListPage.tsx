import { PlusIcon } from 'lucide-react';
import { FormProvider } from 'react-hook-form';
import { Outlet } from 'react-router';
import type { CountNoun } from '@/shared/format/count';
import { ActionLink } from '@/shared/ui/action-link';
import type { ListSectionEmptyCopy } from '@/widgets/list-section';
import { PageHeader } from '@/widgets/page-header';
import { PaginatedListSection } from '@/widgets/paginated-list-section';
import { NEW_CLIENT_PATH } from '@/shared/routes/clientPaths';
import { clientColumns } from './components/clientColumns';
import { ClientListFilterBar } from './components/ClientListFilterBar';
import { useClientListPage } from './useClientListPage';

const EMPTY_COPY: ListSectionEmptyCopy = {
  title: 'Nenhuma pessoa ativa encontrada',
  description: 'Confira a situação selecionada ou use Nova pessoa para cadastrar.',
  searchTitle: (term) => `Nenhuma pessoa encontrada para «${term}»`,
  searchDescription: 'Tente outra busca ou ajuste os filtros.',
};

const FILTERED_EMPTY_COPY: ListSectionEmptyCopy = {
  ...EMPTY_COPY,
  title: 'Nenhuma pessoa encontrada com esses filtros',
};

const ITEM_LABEL: CountNoun = { singular: 'pessoa', plural: 'pessoas' };

export function ClientListPage() {
  const { list, pagination, searchTerm, filterForm, hasAppliedFilters, ...filterBar } =
    useClientListPage();

  return (
    <div className="space-y-4">
      <PageHeader
        actions={
          <ActionLink to={NEW_CLIENT_PATH} icon={PlusIcon}>
            Nova pessoa
          </ActionLink>
        }
      />

      <FormProvider {...filterForm}>
        <ClientListFilterBar {...filterBar} />
      </FormProvider>

      <PaginatedListSection
        {...list}
        getKey={(client) => client.id}
        aria-label="Pessoas"
        columns={clientColumns()}
        emptyCopy={hasAppliedFilters ? FILTERED_EMPTY_COPY : EMPTY_COPY}
        search={{
          term: searchTerm,
          onClear: filterBar.onClearFilters,
          active: hasAppliedFilters,
          clearLabel: 'Limpar filtros',
        }}
        errorTitle="Não foi possível carregar as pessoas."
        pagination={pagination}
        itemLabel={ITEM_LABEL}
      />

      <Outlet />
    </div>
  );
}
