import { useParams } from 'react-router';
import { CategoryFormDialog } from '../../components/CategoryForm/CategoryFormDialog';
import { useCategoryFormPage } from './useCategoryFormPage';

export function CategoryFormPage() {
  const { id } = useParams();
  return <CategoryForm key={id ?? 'new'} />;
}

function CategoryForm() {
  const { methods, isEdit, isLoading, isSaving, canSubmit, onOpenChange, onSubmit } =
    useCategoryFormPage();

  return (
    <CategoryFormDialog
      methods={methods}
      isEdit={isEdit}
      isLoading={isLoading}
      isSaving={isSaving}
      canSubmit={canSubmit}
      onOpenChange={onOpenChange}
      onSubmit={onSubmit}
    />
  );
}
