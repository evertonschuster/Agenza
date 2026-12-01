import type { ApiResult } from '@/shared/api/servicesFacade';
import { categoriesRepository } from '../api/categoriesRepository';
import type { Category, CategoryInput } from '../model/category';
import { categoryDeleted, categorySaved } from '../model/categoryEvents';

export async function createCategory(input: CategoryInput): Promise<ApiResult<Category>> {
  const result = await categoriesRepository.create(input);
  if (result.ok) categorySaved.publish({ id: result.data.id });
  return result;
}

export async function updateCategory(
  id: string,
  input: CategoryInput,
): Promise<ApiResult<Category>> {
  const result = await categoriesRepository.update(id, input);
  if (result.ok) categorySaved.publish({ id: result.data.id });
  return result;
}

export async function deleteCategory(id: string): Promise<ApiResult<void>> {
  const result = await categoriesRepository.delete(id);
  if (result.ok) categoryDeleted.publish({ id });
  return result;
}
