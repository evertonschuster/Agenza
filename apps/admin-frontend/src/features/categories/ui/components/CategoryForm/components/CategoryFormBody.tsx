import { FormErrorBanner, TextField } from '@/shared/form/fields';
import { CATEGORY_NAME_MAX_LENGTH } from '../../../../model/category';
import type { CategoryFormFieldValues } from '../categoryForm';

function CategoryFormBody() {
  return (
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
  );
}

export { CategoryFormBody };
