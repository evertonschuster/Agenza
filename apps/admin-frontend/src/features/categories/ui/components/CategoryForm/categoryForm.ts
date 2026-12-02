import { z } from 'zod';
import { CATEGORY_NAME_MAX_LENGTH, type Category } from '../../../model/category';

export const categoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'O nome da categoria é obrigatório.')
    .max(
      CATEGORY_NAME_MAX_LENGTH,
      `O nome da categoria deve ter no máximo ${CATEGORY_NAME_MAX_LENGTH} caracteres.`,
    ),
});

export type CategoryFormFieldValues = z.input<typeof categoryFormSchema>;
export type CategoryFormValues = z.output<typeof categoryFormSchema>;

export function toCategoryFormFieldValues(category?: Category): CategoryFormFieldValues {
  return { name: category?.name ?? '' };
}

export const CATEGORY_FORM_FIELDS = ['name'] as const;
