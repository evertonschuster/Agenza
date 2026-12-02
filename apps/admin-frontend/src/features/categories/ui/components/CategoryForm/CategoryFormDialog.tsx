import { FormProvider } from 'react-hook-form';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/shared/ui/dialog';
import { FormFieldsSkeleton } from '@/shared/ui/form-field';
import { DialogFormFooter } from '@/widgets/form-footer';
import { CATEGORY_FORM_FIELDS } from './categoryForm';
import { CategoryFormBody } from './components/CategoryFormBody';
import type { CategoryFormDialogProps } from './CategoryFormDialog.types';

function CategoryFormDialog(props: CategoryFormDialogProps) {
  const { methods, isEdit, isLoading, isSaving, canSubmit, onOpenChange, onSubmit, finalFocus } =
    props;

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={!isSaving} finalFocus={finalFocus}>
        <FormProvider {...methods}>
          <form onSubmit={onSubmit} className="contents">
            <DialogHeader>
              <DialogTitle>{isEdit ? 'Editar categoria' : 'Nova categoria'}</DialogTitle>
            </DialogHeader>
            {isLoading ? (
              <FormFieldsSkeleton fieldCount={CATEGORY_FORM_FIELDS.length} />
            ) : (
              <CategoryFormBody />
            )}
            <DialogFormFooter canSubmit={canSubmit} isSaving={isSaving} />
          </form>
        </FormProvider>
      </DialogContent>
    </Dialog>
  );
}

export { CategoryFormDialog };
