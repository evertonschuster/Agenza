import { PlusIcon } from 'lucide-react';
import { FormProvider } from 'react-hook-form';
import { Outlet } from 'react-router';
import type { CountNoun } from '@/shared/format/count';
import { NEW_SERVICE_PATH } from '@/shared/routes/servicePaths';
import { ActionLink } from '@/shared/ui/action-link';
import type { ListSectionEmptyCopy } from '@/widgets/list-section';
import { PageHeader } from '@/widgets/page-header';
import { PaginatedListSection } from '@/widgets/paginated-list-section';
import { ServiceListFilterBar } from './components/ServiceListFilterBar';
import { serviceColumns } from './components/serviceColumns';
import { useServiceListPage } from './useServiceListPage';

const EMPTY_COPY: ListSectionEmptyCopy = {
  title: 'Nenhum serviço ainda',
  description: 'Use o botão Novo serviço para cadastrar o primeiro.',
  searchTitle: () => 'Nenhum serviço encontrado com estes filtros.',
  searchDescription: 'Altere os filtros ou selecione Todos na situação.',
};

const ITEM_LABEL: CountNoun = { singular: 'serviço', plural: 'serviços' };

export function ServiceListPage() {
  const { list, pagination, searchTerm, hasFilters, filterForm, ...filterBar } =
    useServiceListPage();

  return (
    <div className="space-y-4">
      <PageHeader
        actions={
          <ActionLink to={NEW_SERVICE_PATH} icon={PlusIcon}>
            Novo serviço
          </ActionLink>
        }
      />

      <FormProvider {...filterForm}>
        <ServiceListFilterBar {...filterBar} />
      </FormProvider>

      <PaginatedListSection
        {...list}
        getKey={(service) => service.id}
        aria-label="Serviços"
        columns={serviceColumns()}
        emptyCopy={EMPTY_COPY}
        search={{
          term: searchTerm,
          hasFilters,
          clearLabel: 'Limpar filtros',
          onClear: filterBar.onClearFilters,
        }}
        errorTitle="Não foi possível carregar os serviços."
        pagination={pagination}
        itemLabel={ITEM_LABEL}
      />

      <Outlet />
    </div>
  );
}
