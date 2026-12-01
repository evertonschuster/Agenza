import { PencilIcon } from 'lucide-react';
import { ActionLink } from '@/shared/ui/action-link';
import type { Category } from '../../../../model/category';

export function CategoryEditLink({ category }: { category: Category }) {
  return (
    <ActionLink
      to={`${encodeURIComponent(category.id)}/editar`}
      icon={PencilIcon}
      variant="ghost"
      size="icon-sm"
      aria-label={`Editar ${category.name}`}
    />
  );
}
