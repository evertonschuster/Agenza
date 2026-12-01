import { Skeleton } from '@/shared/ui/skeleton';
import type { ListSectionColumn } from '@/widgets/list-section';
import type { Category } from '../../../../model/category';
import { CategoryEditLink } from './CategoryEditLink';

export function categoryColumns(): ListSectionColumn<Category>[] {
  return [
    {
      key: 'name',
      header: 'Nome',
      skeleton: <Skeleton className="h-5 w-36" />,
      cell: (category) => category.name,
    },
    {
      key: 'actions',
      header: 'Ações',
      align: 'end',
      skeleton: <Skeleton className="size-7" />,
      cell: (category) => <CategoryEditLink category={category} />,
    },
  ];
}
