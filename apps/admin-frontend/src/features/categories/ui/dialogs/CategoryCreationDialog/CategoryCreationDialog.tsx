import { CategoryFormDialog } from '../../components/CategoryForm/CategoryFormDialog';
import type { CategoryCreationDialogProps } from './CategoryCreationDialog.types';
import { useCategoryCreationDialog } from './useCategoryCreationDialog';

function CategoryCreationDialog(props: CategoryCreationDialogProps) {
  const { methods, isSaving, onOpenChange, onSubmit } = useCategoryCreationDialog(props);

  return (
    <CategoryFormDialog
      methods={methods}
      isEdit={false}
      isLoading={false}
      isSaving={isSaving}
      canSubmit={!isSaving}
      onOpenChange={onOpenChange}
      onSubmit={onSubmit}
      finalFocus={props.finalFocus}
    />
  );
}

export { CategoryCreationDialog };
