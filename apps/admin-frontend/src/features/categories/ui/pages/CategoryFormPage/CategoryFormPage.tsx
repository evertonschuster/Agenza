import { FormProvider } from 'react-hook-form';
import { useParams } from 'react-router';
import { FormErrorBanner, TextField } from '@/shared/form/fields';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/shared/ui/dialog';
import { FormFieldsSkeleton } from '@/shared/ui/form-field';
import { DialogFormFooter } from '@/widgets/form-footer';
import { CATEGORY_NAME_MAX_LENGTH } from '../../../model/category';
import type { CategoryFormFieldValues } from './categoryForm';
import { useCategoryFormPage } from './useCategoryFormPage';

export function CategoryFormPage() {
  const { id } = useParams();
  return <CategoryForm key={id ?? 'new'} />;
}

function CategoryForm() {
  const { methods, isEdit, isLoading, isSaving, canSubmit, onOpenChange, onSubmit } =
    useCategoryFormPage();

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={!isSaving}>
        <FormProvider {...methods}>
          <form onSubmit={onSubmit} className="contents">
            <DialogHeader>
              <DialogTitle>{isEdit ? 'Editar categoria' : 'Nova categoria'}</DialogTitle>
            </DialogHeader>
            {isLoading ? (
              <FormFieldsSkeleton fieldCount={1} />
            ) : (
              <div className="space-y-4">
                <FormErrorBanner />
                <TextField<CategoryFormFieldValues>
                  name="name"
                  label="Nome"
                  hint={`até ${CATEGORY_NAME_MAX_LENGTH} caracteres`}
                  maxLength={CATEGORY_NAME_MAX_LENGTH}
                  placeholder="Ex.: Fisioterapia"
                  autoComplete="off"
                  autoFocus
                />
              </div>
            )}
            <DialogFormFooter canSubmit={canSubmit} isSaving={isSaving} />
          </form>
        </FormProvider>
      </DialogContent>
    </Dialog>
  );
}
