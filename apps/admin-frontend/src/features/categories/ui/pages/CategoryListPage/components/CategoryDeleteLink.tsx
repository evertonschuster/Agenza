import { Trash2Icon } from 'lucide-react';
import { ActionLink } from '@/shared/ui/action-link';
import type { Category } from '../../../../model/category';

export function CategoryDeleteLink({ category }: { category: Category }) {
  return (
    <ActionLink
      to={`${encodeURIComponent(category.id)}/excluir`}
      icon={Trash2Icon}
      variant="ghost"
      size="icon-sm"
      aria-label={`Excluir ${category.name}`}
    />
  );
}
