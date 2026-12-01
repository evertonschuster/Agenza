import { PlusIcon } from 'lucide-react';
import { FormProvider } from 'react-hook-form';
import { Outlet } from 'react-router';
import { ActionLink } from '@/shared/ui/action-link';
import { ListSection, type ListSectionEmptyCopy } from '@/widgets/list-section';
import { PageHeader } from '@/widgets/page-header';
import { categoryColumns } from './components/categoryColumns';
import { CategoryListFilterBar } from './components/CategoryListFilterBar';
import { useCategoryListPage } from './useCategoryListPage';

const EMPTY_COPY: ListSectionEmptyCopy = {
  title: 'Nenhuma categoria ainda',
  description: 'Use o botão Nova categoria para cadastrar a primeira.',
  searchTitle: (term) => `Nenhuma categoria encontrada para “${term}”`,
  searchDescription: 'Confira a grafia do nome.',
};

export function CategoryListPage() {
  const { list, searchTerm, filterForm, ...filterBar } = useCategoryListPage();

  return (
    <div className="space-y-4">
      <PageHeader
        actions={
          <ActionLink to="nova" icon={PlusIcon}>
            Nova categoria
          </ActionLink>
        }
      />

      <FormProvider {...filterForm}>
        <CategoryListFilterBar {...filterBar} />
      </FormProvider>

      <ListSection
        {...list}
        getKey={(category) => category.id}
        aria-label="Categorias"
        columns={categoryColumns()}
        emptyCopy={EMPTY_COPY}
        search={{ term: searchTerm, onClear: filterBar.onClearFilters }}
        errorTitle="Não foi possível carregar as categorias."
      />

      <Outlet />
    </div>
  );
}
