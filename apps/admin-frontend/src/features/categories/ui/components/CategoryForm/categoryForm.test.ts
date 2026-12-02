import { describe, expect, it } from 'vitest';
import { CATEGORY_NAME_MAX_LENGTH } from '../../../model/category';
import { categoryFormSchema, toCategoryFormFieldValues } from './categoryForm';

describe('formulário de categoria', () => {
  it('remove espaços nas extremidades do nome', () => {
    expect(categoryFormSchema.parse({ name: '  Fisioterapia  ' })).toEqual({
      name: 'Fisioterapia',
    });
  });

  it.each(['', '   '])('exige um nome preenchido: %j', (name) => {
    const result = categoryFormSchema.safeParse({ name });
    expect(result.success).toBe(false);
    if (!result.success)
      expect(result.error.issues[0]?.message).toBe('O nome da categoria é obrigatório.');
  });

  it('aceita 60 caracteres e recusa um nome acima do limite', () => {
    expect(
      categoryFormSchema.safeParse({ name: 'a'.repeat(CATEGORY_NAME_MAX_LENGTH) }).success,
    ).toBe(true);
    const result = categoryFormSchema.safeParse({ name: 'a'.repeat(CATEGORY_NAME_MAX_LENGTH + 1) });
    expect(result.success).toBe(false);
    if (!result.success)
      expect(result.error.issues[0]?.message).toBe(
        'O nome da categoria deve ter no máximo 60 caracteres.',
      );
  });

  it('prepara os valores do cadastro e da edição com somente o nome', () => {
    expect(toCategoryFormFieldValues()).toEqual({ name: '' });
    expect(toCategoryFormFieldValues({ id: 'c1', name: 'Fisioterapia' })).toEqual({
      name: 'Fisioterapia',
    });
  });
});
