import { Skeleton } from '@/shared/ui/skeleton';
import type { ListSectionColumn } from '@/widgets/list-section';
import type { Category } from '../../../../model/category';
import { CategoryEditLink } from './CategoryEditLink';
import { CategoryDeleteLink } from './CategoryDeleteLink';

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
      skeleton: (
        <div className="flex items-center gap-1">
          <Skeleton className="size-7" />
          <Skeleton className="size-7" />
        </div>
      ),
      cell: (category) => (
        <div className="flex items-center gap-1">
          <CategoryEditLink category={category} />
          <CategoryDeleteLink category={category} />
        </div>
      ),
    },
  ];
}
