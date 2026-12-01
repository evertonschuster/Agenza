import { useParams } from 'react-router';
import { ConfirmDialog } from '@/widgets/confirm-dialog';
import { useCategoryDeletePage } from './useCategoryDeletePage';

export function CategoryDeletePage() {
  const { id } = useParams();
  return <CategoryDeleteDialog key={id} />;
}

function CategoryDeleteDialog() {
  const { category, onOpenChange, onConfirm } = useCategoryDeletePage();

  return (
    <ConfirmDialog
      loading={!category}
      onOpenChange={onOpenChange}
      onConfirm={onConfirm}
      confirmation={{
        title: 'Excluir categoria?',
        description: category && (
          <>
            <span className="block">
              Tem certeza que deseja excluir a categoria "{category.name}"?
            </span>
            <span className="block">A categoria deixará de aparecer no catálogo.</span>
          </>
        ),
      }}
      error={{
        blockedTitle: 'Não é possível excluir a categoria',
        blockedRetryLabel: 'Tentar excluir novamente',
      }}
      success={{
        title: 'Categoria excluída',
        description: category && `"${category.name}" foi excluída do catálogo.`,
      }}
    />
  );
}
