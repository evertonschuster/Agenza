import { FormProvider } from 'react-hook-form';
import { Skeleton } from '@/shared/ui/skeleton';
import {
  ListSection,
  type ListSectionColumn,
  type ListSectionEmptyCopy,
} from '@/widgets/list-section';
import { PageHeader } from '@/widgets/page-header';
import type { Category } from '../../../model/category';
import { CategoryListFilterBar } from './components/CategoryListFilterBar';
import { useCategoryListPage } from './useCategoryListPage';

const EMPTY_COPY: ListSectionEmptyCopy = {
  title: 'Nenhuma categoria ainda',
  description: 'As categorias cadastradas aparecerão aqui.',
  searchTitle: (term) => `Nenhuma categoria encontrada para “${term}”`,
  searchDescription: 'Confira a grafia do nome.',
};

const COLUMNS: ListSectionColumn<Category>[] = [
  {
    key: 'name',
    header: 'Nome',
    skeleton: <Skeleton className="h-5 w-36" />,
    cell: (category) => category.name,
  },
];

export function CategoryListPage() {
  const { list, searchTerm, filterForm, ...filterBar } = useCategoryListPage();

  return (
    <div className="space-y-4">
      <PageHeader />

      <FormProvider {...filterForm}>
        <CategoryListFilterBar {...filterBar} />
      </FormProvider>

      <ListSection
        {...list}
        getKey={(category) => category.id}
        aria-label="Categorias"
        columns={COLUMNS}
        emptyCopy={EMPTY_COPY}
        search={{ term: searchTerm, onClear: filterBar.onClearFilters }}
        errorTitle="Não foi possível carregar as categorias."
      />
    </div>
  );
}
